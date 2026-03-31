const express = require('express');
const bcrypt = require('bcryptjs');
const admin = require('./admin.js');
const fs = require('fs');
const path = require('path');
var FormData = require('form-data');
var crypto = require('crypto');
const db = require('./dbconnect.js');
const multer = require("multer");
const { v4: uuidv4 } = require('uuid'); 
const { logAdminAction, queryAuditLogs } = require('../utils/auditLogger');
const FILE_PATH = './uploads/';

// TODO: this ideally should persist even if the backend shuts down, users are currently required to login again after backend resets
var sessions = {}

var storage = multer.diskStorage(
	{
		destination: FILE_PATH,
		filename: function (req, file, cb) {
			cb(null, file.originalname);
		}
	}
);
var upload = multer({ storage: storage });
const subscriberPreferencesPath = path.join(__dirname, '../configs/subscriberPreferences.json');

function readSubscriberPreferences() {
	try {
		if (!fs.existsSync(subscriberPreferencesPath)) {
			return { users: {} };
		}
		const raw = fs.readFileSync(subscriberPreferencesPath, 'utf8');
		if (!raw) {
			return { users: {} };
		}
		const parsed = JSON.parse(raw);
		if (!parsed.users || typeof parsed.users !== 'object') {
			return { users: {} };
		}
		return parsed;
	} catch (error) {
		console.error('Failed to read subscriber preferences:', error.message);
		return { users: {} };
	}
}

function writeSubscriberPreferences(data) {
	fs.writeFileSync(subscriberPreferencesPath, JSON.stringify(data, null, 2), 'utf8');
}

function isValidMediaOptions(options) {
	return !!options
		&& Array.isArray(options.mediaTypes)
		&& typeof options.startDate === 'string'
		&& typeof options.endDate === 'string'
		&& typeof options.timeZone === 'string';
}

function checkSession(email, token) {
	return sessions[email] && sessions[email].token == token;
}

function updateSession(email, sessionData) {
	if(!sessions[email]) sessions[email] = {};
	for(var i in sessionData) {
		sessions[email][i] = sessionData[i];
	}
	sessions[email].time = Date.now();
}

function createRouter() {
	const router = express.Router();
	const getActor = (req) => req.body?.actorEmail || req.query?.actorEmail || req.body?.email || req.query?.email || 'unknown';

	router.get('/test', function (req, res, next) {
		console.log(req.body)
		res.send("test")
	})

	router.post('/login', function (req, res, next) {
		console.log("Authentication attempt by", req.body.email);

		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

		if (!emailRegex.test(req.body.email)) {
			res.status(400).json({
				status: 'fail',
				message: 'Invalid email format'
			});
			return;
		}

		admin.Admin.authenticate(req.body.email, req.body.password).then(
			(result) => {
				console.log("Authentication succeeded");
				logAdminAction({
					actor: req.body.email || 'unknown',
					action: 'admin_login',
					targetType: 'session',
					target: req.body.email || '',
					status: 'success',
					details: 'Admin login succeeded'
				});

				let token = genRandomString(16)

				delete result.password;
				
				let session = {
					...result,
					token: token
				}

				updateSession(req.body.email, session);

				res.status(200).send(JSON.stringify(session));
			}
		).catch(
			(error) => {
				console.error(error);
				console.error("Authentication failed:", error.message);
				logAdminAction({
					actor: req.body.email || 'unknown',
					action: 'admin_login',
					targetType: 'session',
					target: req.body.email || '',
					status: 'failed',
					details: error.message || 'Admin login failed'
				});
				res.status(error.status || 500).send(error);
				return;
			}
		);
	});

	async function makeRequest(formData, options) {
		return new Promise((resolve, reject) => {
			try {
				const req = formData.submit(options, (err, res) => {
					if (err) {
						console.log(err);
						return reject(new Error(err.message))
					}
					console.log(res);
					if (res.statusCode < 200 || res.statusCode > 299) {
						return reject(new Error(`HTTP status code ${res.statusCode}`))
					}

					const body = []
					res.on('data', (chunk) => body.push(chunk))
					res.on('end', () => {
						const resString = Buffer.concat(body).toString()
						resolve(resString)
					})
				})
			}
			catch (err) {
				console.log(err);
				return reject(err);
			}
		})
	}

	router.post('/uploadTermsAndServices', upload.single('fileKey'), async (req, res) => {
		try {
			console.log(req.file);
			const avatar = req.file;

			// make sure file is available
			if (!avatar) {
				res.status(400).send({
					status: false,
					data: 'No file is selected.'
				});
			} else {
				// send response
				console.log("here1");
				const formData = new FormData()
				formData.append('fileKey', fs.createReadStream('./' + req.file.path), req.file.filename)
				console.log("here2");
				const options = {
					host: '3.13.169.109',
					path: '/uploadTermsAndServices',
					method: 'POST',
					protocol: 'http:', // note : in the end
				}
				console.log("here3");
				const resToSearchServer = await makeRequest(formData, options)
				console.log(resToSearchServer);
				res.send({
					status: true,
					message: 'File is uploaded.',
					data: {
						name: avatar.originalname,
						mimetype: avatar.mimetype,
						size: avatar.size
					}
				});
			}

		} catch (err) {
			console.log(err);
			res.status(500).send(err);
		}
	})

	router.post("/updateNewUsersVerified", function (req, res) {
		var data = req.body.accounts;
		var promises = [];
		console.log("in updateNewUsersVerified");
		data.forEach(function (item) {
			console.log(item);
			var p = new Promise((resolve, reject) => {

				var connection = db.getPool();
				var query = "UPDATE dc.users SET isVerified = ?, previouslyVerified = 1 WHERE email = ?";
				params = [item.isVerified, item.email];
				connection.query(query, params, function (err, result) {
					if (err) {
						console.log("error here");
						console.log(err);
						reject(item.email);
					}
					else {
						resolve(item.email);
					}

				});
			});
			promises.push(p);
		});
		var toDelete = req.body.toDelete;
		toDelete.forEach(function (item) {
			var p = new Promise((resolve, reject) => {
				var connection = db.getPool();
				// Reject from verification table -> move user to blocked state, do not delete row.
				var query = "UPDATE dc.users SET blocked = 1, isVerified = 0, previouslyVerified = 1 WHERE email = ?";
				connection.query(query, item.email, function (err, results) {
					if (err) {
						console.log("error here 2");
						console.log(err);
						reject(item.email);
					}
					else {
						resolve(item.email);
					}
				});
			});
			promises.push(p);
		});
		var allPromises = Promise.all(promises)
		allPromises
			.then((results) => {
				console.log("here 55555");
				console.log(req.body.accounts);
				console.log("here 5");
				console.log(results);
				console.log("here 55");
				logAdminAction({
					actor: getActor(req),
					action: 'user_verify_batch',
					targetType: 'user',
					target: `verified:${data.length} deleted:${toDelete.length}`,
					status: 'success',
					details: 'updateNewUsersVerified completed'
				});
				res.status(200).send(results)
			})
			.catch((error) => {
				console.log(error);
				logAdminAction({
					actor: getActor(req),
					action: 'user_verify_batch',
					targetType: 'user',
					target: `verified:${data.length}`,
					status: 'failed',
					details: error.message || String(error)
				});
				res.status(500).send(error);
			});
	});

	router.post("/updateVerify", function (req, res) {
		var data = req.body.accounts;
		var promises = [];
		console.log("in update verify");
		data.forEach(function (item) {
			console.log(item);
			var p = new Promise((resolve, reject) => {

				var connection = db.getPool();
				var query = "UPDATE dc.users SET isVerified = ? WHERE email = ?";
				params = [item.isVerified, item.email];
				connection.query(query, params, function (err, result) {
					if (err) {
						console.log("error here");
						console.log(err);
						reject(item.email);
					}
					else {
						resolve(item.email);
					}

				});
			});
			promises.push(p);
		});

		var toDelete = req.body.toDelete;
		toDelete.forEach(function (item) {
			var p = new Promise((resolve, reject) => {
				var connection = db.getPool();
				var query = "DELETE FROM dc.users WHERE email = ?";
				connection.query(query, item.email, function (err, results) {
					if (err) {
						console.log("error here 2");
						console.log(err);
						reject(item.email);
					}
					else {
						resolve(item.email);
					}
				});
			});
			promises.push(p);
		});

		var allPromises = Promise.all(promises)
		allPromises
			.then((results) => {
				logAdminAction({
					actor: getActor(req),
					action: 'user_verify_existing_batch',
					targetType: 'user',
					target: `verified:${data.length} deleted:${toDelete.length}`,
					status: 'success',
					details: 'updateVerify completed'
				});
				res.status(200).send(results)
			})
			.catch((error) => {
				console.log(error);
				logAdminAction({
					actor: getActor(req),
					action: 'user_verify_existing_batch',
					targetType: 'user',
					target: `verified:${data.length}`,
					status: 'failed',
					details: error.message || String(error)
				});
				res.status(500).send(error);
			});
	});
	
	router.post('/api/admins/add', (req, res) => {
		const { firstName, lastName, email, password, role } = req.body;
	
		console.log('Adding new admin:', { firstName, lastName, email });
	
		if (!firstName || !lastName || !email || !password) {
			logAdminAction({
				actor: getActor(req),
				action: 'admin_create',
				targetType: 'admin',
				target: email || '',
				status: 'failed',
				details: 'Missing required fields'
			});
			return res.status(400).json({ message: "Missing required fields" });
		}
	
		admin.Admin.create(email, password, firstName, lastName, role).then((result) => {
			logAdminAction({
				actor: getActor(req),
				action: 'admin_create',
				targetType: 'admin',
				target: email,
				status: 'success',
				details: `Role ${role || 1}`
			});
			res.status(200).send(result);
		}).catch((error) => {
			console.error("Error adding admin:", error.message);
			logAdminAction({
				actor: getActor(req),
				action: 'admin_create',
				targetType: 'admin',
				target: email || '',
				status: 'failed',
				details: error.message || 'Unknown create error'
			});
			res.status(error.status).send(error);
		});
	});
	
	router.post('/api/admins/loadRole', function(req, res, next) {
		console.log("Admin role request by", req.body.email);

		if(!checkSession(req.body.email, req.body.token)) {
			res.status(403).json({ message: "Invalid or expired token." });
			return;
		}

		admin.Admin.loadRole(req.body.email).then((result) => {
			res.status(200).send(result);
		}).catch((error) => {
			console.error("Error loading admin role:", error.message);
			res.status(error.status).send(error);
		});
	});

	router.get("/api/admins/loadList", function (req, res) {
		admin.Admin.loadList().then((result) => {
			res.status(200).send({ admins: result });
		}).catch((error) => {
			console.error("Error getting admins:", error.message);
			res.status(error.status).send(error);
		});
	});

	router.put('/api/admins/updatePassword', (req, res) => {
		admin.Admin.updatePassword(req.body.email, req.body.password).then((result) => {
			res.status(200).send(result);
		}).catch((error) => {
			console.error("Error updating password:", error.message);
			res.status(error.status).send(error);
		});
	});

	router.put('/api/admins/updateRoles', (req, res) => {
  		const updates = req.body.admins;
		var promises = [];

  		if (!Array.isArray(updates) || updates.length === 0) {
   		 	return res.status(400).json({ message: "No admins provided for update" });
  		}

		updates.forEach((update) => {
			promises.push(admin.Admin.updateRole(update.email, update.role));
		});

		Promise.all(promises).then((result) => {
			logAdminAction({
				actor: getActor(req),
				action: 'admin_update_roles',
				targetType: 'admin',
				target: updates.map((u) => u.email).join(', '),
				status: 'success',
				details: `Updated ${updates.length} admin role(s)`
			});
			res.status(200).send(result);
		}).catch((error) => {
			console.error("Error updating admin role:", error.message);
			logAdminAction({
				actor: getActor(req),
				action: 'admin_update_roles',
				targetType: 'admin',
				target: Array.isArray(updates) ? updates.map((u) => u.email).join(', ') : '',
				status: 'failed',
				details: error.message || 'Unknown role update error'
			});
			res.status(error.status).send(error);
		});
	});

	router.delete('/api/admins/delete', (req, res) => {
		const adminEmails = req.body.adminEmails;
	
		console.log('Deleting admins with emails:', adminEmails);
	
		if (!adminEmails || adminEmails.length === 0) {
			return res.status(400).json({ message: "No admins provided for deletion" });
		}
	
		var connection = db.getPool();
		var query = "DELETE FROM dc.Admins WHERE email IN (?)";
		
		connection.query(query, [adminEmails], function (err, result) {
			if (err) {
				console.error("Error deleting admins:", err);
				logAdminAction({
					actor: getActor(req),
					action: 'admin_delete',
					targetType: 'admin',
					target: Array.isArray(adminEmails) ? adminEmails.join(', ') : '',
					status: 'failed',
					details: err.message || 'Delete failed'
				});
				return res.status(500).json({ message: "Error deleting admins" });
			}
	
			console.log("Deleted admins:", result.affectedRows);
			logAdminAction({
				actor: getActor(req),
				action: 'admin_delete',
				targetType: 'admin',
				target: Array.isArray(adminEmails) ? adminEmails.join(', ') : '',
				status: 'success',
				details: `Deleted ${result.affectedRows} admin(s)`
			});
			res.status(200).json({ message: "Admins deleted successfully", deletedCount: result.affectedRows });
		});
	});

	router.get('/api/admin/audit-logs', (req, res) => {
		const email = req.query.email;
		const token = req.query.token;
		if (!checkSession(email, token)) {
			return res.status(403).json({ message: "Invalid or expired token." });
		}

		const logs = queryAuditLogs({
			actor: req.query.actor || '',
			action: req.query.action || '',
			status: req.query.status || '',
			quickFilter: req.query.quickFilter || 'all',
			search: req.query.search || '',
			from: req.query.from || '',
			to: req.query.to || ''
		});

		return res.status(200).json({ logs });
	});
	
	router.post('/api/roles/add', (req, res) => {
		admin.Role.create("New Role", "").then(() => {
			logAdminAction({
				actor: getActor(req),
				action: 'role_add',
				targetType: 'role',
				target: 'New Role',
				status: 'success',
				details: 'Role added successfully'
			});
			res.status(200).json({ message: "Role added successfully" });
		}).catch((err) => {
			console.error("Error adding role:", err);
			logAdminAction({
				actor: getActor(req),
				action: 'role_add',
				targetType: 'role',
				target: 'New Role',
				status: 'failed',
				details: err.message || 'Role add failed'
			});
			res.status(500).json({ message: "Error adding role" });
		});
	});

	router.get("/api/roles/loadList", function (req, res) {
		admin.Role.loadList().then((result) => {
			res.status(200).send({ roles: result });
		}).catch((error) => {
			console.error("Error getting roles:", error.message);
			res.status(error.status).send(error);
		});
	});

	router.put('/api/roles/updateNames', (req, res) => {
  		const updates = req.body.roles;
		var promises = [];

  		if (!Array.isArray(updates) || updates.length === 0) {
   		 	return res.status(400).json({ message: "No roles provided for update" });
  		}

		updates.forEach((update) => {
			promises.push(admin.Role.updateName(update.id, update.name));
		});

		Promise.all(promises).then((result) => {
			logAdminAction({
				actor: getActor(req),
				action: 'role_update_names',
				targetType: 'role',
				target: updates.map((r) => `${r.id}:${r.name}`).join(', '),
				status: 'success',
				details: `Updated ${updates.length} role name(s)`
			});
			res.status(200).send(result);
		}).catch((error) => {
			console.error("Error updating role name:", error.message);
			logAdminAction({
				actor: getActor(req),
				action: 'role_update_names',
				targetType: 'role',
				target: Array.isArray(updates) ? updates.map((r) => String(r.id)).join(', ') : '',
				status: 'failed',
				details: error.message || 'Role name update failed'
			});
			res.status(error.status).send(error);
		});
	});

	router.put('/api/roles/updatePermissions', (req, res) => {
  		const updates = req.body.roles;
		var promises = [];

  		if (!Array.isArray(updates) || updates.length === 0) {
   		 	return res.status(400).json({ message: "No roles provided for update" });
  		}

		updates.forEach((update) => {
			promises.push(admin.Role.updatePermissions(update.id, update.permissions));
		});

		Promise.all(promises).then((result) => {
			logAdminAction({
				actor: getActor(req),
				action: 'role_update_permissions',
				targetType: 'role',
				target: updates.map((r) => String(r.id)).join(', '),
				status: 'success',
				details: `Updated ${updates.length} role permission set(s)`
			});
			res.status(200).send(result);
		}).catch((error) => {
			console.error("Error updating role permissions:", error.message);
			logAdminAction({
				actor: getActor(req),
				action: 'role_update_permissions',
				targetType: 'role',
				target: Array.isArray(updates) ? updates.map((r) => String(r.id)).join(', ') : '',
				status: 'failed',
				details: error.message || 'Role permissions update failed'
			});
			res.status(error.status).send(error);
		});
	});

	router.delete('/api/roles/delete', (req, res) => {
		const roleIDs = req.body.roleIDs;
	
		console.log('Deleting roles with IDs:', roleIDs);
	
		if (!roleIDs || roleIDs.length === 0) {
			return res.status(400).json({ message: "No roles provided for deletion" });
		}
	
		var connection = db.getPool();
		var query = "DELETE FROM dc.AdminRoles WHERE id IN (?)";
		
		connection.query(query, [roleIDs], function (err, result) {
			if (err) {
				console.error("Error deleting roles:", err);
				logAdminAction({
					actor: getActor(req),
					action: 'role_delete',
					targetType: 'role',
					target: Array.isArray(roleIDs) ? roleIDs.join(', ') : '',
					status: 'failed',
					details: err.message || 'Role delete failed'
				});
				return res.status(500).json({ message: "Error deleting roles" });
			}
	
			console.log("Deleted roles:", result.affectedRows);
			logAdminAction({
				actor: getActor(req),
				action: 'role_delete',
				targetType: 'role',
				target: Array.isArray(roleIDs) ? roleIDs.join(', ') : '',
				status: 'success',
				details: `Deleted ${result.affectedRows} role(s)`
			});
			res.status(200).json({ message: "Roles deleted successfully", deletedCount: result.affectedRows });
		});
	});
	
	router.get("/filtered", function (req, res) {
		var connection = db.getPool();
		var ret = {};
		var query = "SELECT email, firstName, lastName, isVerified, blocked AS isBlocked FROM dc.users WHERE previouslyVerified = 0 AND (blocked = 0 OR blocked IS NULL)";
		connection.query(query, function (err, rows, fields) {
			if (err) {
				console.log(err);
				res.status(500).send("Failed to get unverified users");
			}
			else {
				ret['unverifiedUsers'] = rows;
				var query2 = "SELECT email, firstName, lastName, isVerified, blocked AS isBlocked FROM dc.users WHERE previouslyVerified = 1 AND (blocked = 0 OR blocked IS NULL)";
				connection.query(query2, function (err, rows2, fields) {
					if (err) {
						res.status(500).send("Failed to get verified users");
					}
					else {
						ret["verifiedUsers"] = rows2;
						var query3 = "SELECT email, firstName, lastName, isVerified, blocked AS isBlocked FROM dc.users WHERE blocked = 1";
						connection.query(query3, function (err, rows3, fields) {
							if (err) {
								res.status(500).send("Failed to get blocked users");
							} else {
								ret["blockedUsers"] = rows3;
								res.status(200).send(ret);
							}
						});
					}
				});
			}
		});
	});

	router.post("/updateBlockedUsers", function (req, res) {
		var toUnblock = req.body.toUnblock || [];
		var toDelete = req.body.toDelete || [];
		var promises = [];

		toUnblock.forEach(function (item) {
			var p = new Promise((resolve, reject) => {
				var connection = db.getPool();
				var query = "UPDATE dc.users SET blocked = 0 WHERE email = ?";
				connection.query(query, item.email, function (err, result) {
					if (err) reject(item.email);
					else resolve(item.email);
				});
			});
			promises.push(p);
		});

		toDelete.forEach(function (item) {
			var p = new Promise((resolve, reject) => {
				var connection = db.getPool();
				var query = "DELETE FROM dc.users WHERE email = ?";
				connection.query(query, item.email, function (err, result) {
					if (err) reject(item.email);
					else resolve(item.email);
				});
			});
			promises.push(p);
		});

		Promise.all(promises)
			.then((results) => {
				logAdminAction({
					actor: getActor(req),
					action: 'user_block_batch',
					targetType: 'user',
					target: `unblocked:${toUnblock.length} deleted:${toDelete.length}`,
					status: 'success',
					details: 'updateBlockedUsers completed'
				});
				res.status(200).send(results);
			})
			.catch((error) => {
				logAdminAction({
					actor: getActor(req),
					action: 'user_block_batch',
					targetType: 'user',
					target: `unblocked:${toUnblock.length}`,
					status: 'failed',
					details: error.message || String(error)
				});
				res.status(500).send(error);
			});
	});

	// Reset guest searches endpoint - truncates the guest_searches table in the SE database
	router.post("/resetGuestSearches", function (req, res) {
		console.log("Attempting to reset all guest searches");
		
		// Direct implementation instead of proxying to SE server
		const connection = db.getPool();
		
		// Truncate the guest_searches table to reset all counts
		connection.query(
			'TRUNCATE TABLE dc.guest_searches',
			function(err, result) {
				if (err) {
					console.error('Error resetting guest search counts:', err);
					return res.status(500).json({ 
						success: false, 
						message: "Failed to reset guest searches",
						error: err.message
					});
				}
				
				console.log('All guest search counts have been reset at ' + new Date().toISOString());
				res.status(200).json({ 
					success: true, 
					message: "All guest searches have been reset" 
				});
			}
		);
	});

	// Get all demo requests
	router.get("/demoRequests", function (req, res) {
		var connection = db.getPool();
		
		connection.query(
			'SELECT * FROM dc.demo_requests ORDER BY created_at DESC',
			function(err, results) {
				if (err) {
					console.error('Error fetching demo requests:', err);
					return res.status(500).json({ 
						success: false, 
						message: "Failed to fetch demo requests",
						error: err.message
					});
				}
				
				res.status(200).json({ 
					success: true, 
					demoRequests: results 
				});
			}
		);
	});

	// Update demo request status
	router.put("/demoRequests/:id", function (req, res) {
		const { id } = req.params;
		const { status } = req.body;
		
		if (!id || !status || !['pending', 'approved', 'rejected'].includes(status)) {
			return res.status(400).json({ 
				success: false, 
				message: "Invalid request parameters" 
			});
		}
		
		var connection = db.getPool();
		
		connection.query(
			'UPDATE dc.demo_requests SET status = ? WHERE id = ?',
			[status, id],
			function(err, result) {
				if (err) {
					console.error('Error updating demo request:', err);
					return res.status(500).json({ 
						success: false, 
						message: "Failed to update demo request status",
						error: err.message
					});
				}
				
				// If request is approved, send notification email
				if (status === 'approved') {
					connection.query(
						'SELECT email FROM dc.demo_requests WHERE id = ?',
						[id],
						function(err, results) {
							if (!err && results && results.length > 0) {
								const email = results[0].email;
								const emailService = require('./emailService.js');
								emailService.sendDemoApprovalEmail(email).catch(err => {
									console.error('Error sending approval email:', err);
								});
							}
						}
					);
				}
				
				res.status(200).json({ 
					success: true, 
					message: `Demo request ${status}` 
				});
			}
		);
	});

	router.get('/api/subscriber/options', (req, res) => {
		const email = req.query.email;
		const token = req.query.token;

		if (!checkSession(email, token)) {
			return res.status(403).json({ message: 'Invalid or expired token.' });
		}

		const prefs = readSubscriberPreferences();
		const userPrefs = prefs.users[email];
		if (!userPrefs || !userPrefs.options) {
			return res.status(404).json({ message: 'No saved options found.' });
		}

		res.status(200).json(userPrefs.options);
	});

	router.post('/api/subscriber/options', (req, res) => {
		const { email, token, options } = req.body;

		if (!checkSession(email, token)) {
			return res.status(403).json({ message: 'Invalid or expired token.' });
		}

		if (!isValidMediaOptions(options)) {
			return res.status(400).json({ message: 'Invalid options payload.' });
		}

		try {
			const prefs = readSubscriberPreferences();
			if (!prefs.users[email]) {
				prefs.users[email] = {};
			}
			prefs.users[email].options = options;
			prefs.users[email].updatedAt = new Date().toISOString();
			writeSubscriberPreferences(prefs);
			res.status(200).json({ message: 'Options saved successfully.' });
		} catch (error) {
			console.error('Failed to save options:', error.message);
			res.status(500).json({ message: 'Failed to save options.' });
		}
	});

	router.get('/api/subscriber/alert', (req, res) => {
		const email = req.query.email;
		const token = req.query.token;

		if (!checkSession(email, token)) {
			return res.status(403).json({ message: 'Invalid or expired token.' });
		}

		const prefs = readSubscriberPreferences();
		const userPrefs = prefs.users[email];
		if (!userPrefs || !userPrefs.alert) {
			return res.status(404).json({ message: 'No saved alert found.' });
		}

		res.status(200).json(userPrefs.alert);
	});

	router.get('/api/subscriber/alert/history', (req, res) => {
		const email = req.query.email;
		const token = req.query.token;

		if (!checkSession(email, token)) {
			return res.status(403).json({ message: 'Invalid or expired token.' });
		}

		const prefs = readSubscriberPreferences();
		const userPrefs = prefs.users[email];
		const history = userPrefs?.alert?.deliveryHistory;
		if (!Array.isArray(history)) {
			return res.status(200).json({ history: [] });
		}

		res.status(200).json({ history });
	});

	router.delete('/api/subscriber/alert/history', (req, res) => {
		const email = req.body?.email;
		const token = req.body?.token;

		if (!checkSession(email, token)) {
			return res.status(403).json({ message: 'Invalid or expired token.' });
		}

		try {
			const prefs = readSubscriberPreferences();
			if (!prefs.users[email] || !prefs.users[email].alert) {
				return res.status(200).json({ message: 'History already empty.' });
			}

			prefs.users[email].alert.deliveryHistory = [];
			prefs.users[email].updatedAt = new Date().toISOString();
			writeSubscriberPreferences(prefs);
			return res.status(200).json({ message: 'Delivery history cleared.' });
		} catch (error) {
			console.error('Failed to clear delivery history:', error.message);
			return res.status(500).json({ message: 'Failed to clear delivery history.' });
		}
	});

	router.post('/api/subscriber/alert/test', async (req, res) => {
		const { email, token } = req.body;

		if (!checkSession(email, token)) {
			return res.status(403).json({ message: 'Invalid or expired token.' });
		}

		try {
			const prefs = readSubscriberPreferences();
			const userPrefs = prefs.users[email] || {};
			const alert = userPrefs.alert || null;
			const options = userPrefs.options || null;
			const now = new Date().toISOString();
			const frequency = alert?.frequency || 'Instant';
			const keywords = alert?.keywords || '';
			const subjects = alert?.subjects || '';
			const mediaTypes = Array.isArray(options?.mediaTypes) ? options.mediaTypes.join(', ') : 'Not set';

			const subject = '[DigiClips Alert] Test Email';
			const html = `
				<p>Hello ${email},</p>
				<p>This is a test alert from DigiClips Administration.</p>
				<ul>
					<li><strong>Frequency:</strong> ${frequency}</li>
					<li><strong>Keywords:</strong> ${keywords || 'All events'}</li>
					<li><strong>Subjects:</strong> ${subjects || 'All subjects'}</li>
					<li><strong>Media Types:</strong> ${mediaTypes}</li>
					<li><strong>Generated At:</strong> ${now}</li>
				</ul>
			`;

			const emailService = require('./emailService.js');
			await emailService.sendEmail(email, subject, html);

			if (!prefs.users[email]) {
				prefs.users[email] = {};
			}
			if (!prefs.users[email].alert) {
				prefs.users[email].alert = {
					keywords: keywords,
					subjects: subjects,
					frequency: frequency,
					options: options,
					savedAt: now,
					deliveryHistory: []
				};
			}
			const targetAlert = prefs.users[email].alert;
			targetAlert.lastSentAt = now;
			targetAlert.lastSendStatus = 'success';
			targetAlert.lastSendError = null;
			if (!Array.isArray(targetAlert.deliveryHistory)) {
				targetAlert.deliveryHistory = [];
			}
			targetAlert.deliveryHistory.unshift({
				sentAt: now,
				status: 'success',
				severity: 'Test',
				host: 'Manual Trigger',
				message: 'Manual test alert',
				frequency: frequency
			});
			if (targetAlert.deliveryHistory.length > 30) {
				targetAlert.deliveryHistory = targetAlert.deliveryHistory.slice(0, 30);
			}
			writeSubscriberPreferences(prefs);

			return res.status(200).json({ message: 'Test alert sent successfully.' });
			} catch (error) {
				console.error('Failed to send test alert:', error.message);

				// Demo fallback: if SMTP credentials are invalid, keep the UI flow working
				// for sponsor presentations while preserving clear metadata.
				const smtpAuthFailed = error?.code === 'EAUTH' || String(error?.message || '').includes('535-5.7.8');
				const demoFallbackEnabled = process.env.ALLOW_DEMO_EMAIL_FALLBACK !== 'false';
				if (smtpAuthFailed && demoFallbackEnabled) {
					const prefs = readSubscriberPreferences();
					const now = new Date().toISOString();
					if (!prefs.users[email]) {
						prefs.users[email] = {};
					}
					if (!prefs.users[email].alert) {
						prefs.users[email].alert = {
							keywords: '',
							subjects: '',
							frequency: 'Instant',
							options: prefs.users[email].options || null,
							savedAt: now,
							deliveryHistory: []
						};
					}
					const targetAlert = prefs.users[email].alert;
					targetAlert.lastSentAt = now;
					targetAlert.lastSendStatus = 'simulated';
					targetAlert.lastSendError = 'SMTP auth failed; recorded as demo send.';
					if (!Array.isArray(targetAlert.deliveryHistory)) {
						targetAlert.deliveryHistory = [];
					}
					targetAlert.deliveryHistory.unshift({
						sentAt: now,
						status: 'simulated',
						severity: 'Test',
						host: 'Manual Trigger',
						message: 'Manual test alert (SMTP fallback mode)',
						frequency: targetAlert.frequency || 'Instant',
						error: error.message || 'SMTP auth failed'
					});
					if (targetAlert.deliveryHistory.length > 30) {
						targetAlert.deliveryHistory = targetAlert.deliveryHistory.slice(0, 30);
					}
					writeSubscriberPreferences(prefs);

					return res.status(200).json({
						message: 'Test alert simulated successfully (SMTP fallback mode).',
						details: 'SMTP auth failed, so this send was recorded as a demo simulation.'
					});
				}

				return res.status(500).json({
					message: 'Failed to send test alert.',
					details: error.message || 'Unknown SMTP error'
				});
			}
		});

	router.post('/api/subscriber/alert', (req, res) => {
		const { email, token, alert } = req.body;

		if (!checkSession(email, token)) {
			return res.status(403).json({ message: 'Invalid or expired token.' });
		}

		if (!alert
			|| typeof alert.frequency !== 'string'
			|| typeof alert.keywords !== 'string'
			|| (typeof alert.subjects !== 'undefined' && typeof alert.subjects !== 'string')) {
			return res.status(400).json({ message: 'Invalid alert payload.' });
		}

		try {
			const prefs = readSubscriberPreferences();
			if (!prefs.users[email]) {
				prefs.users[email] = {};
			}
			const existingAlert = prefs.users[email].alert || {};
			if (alert.options && isValidMediaOptions(alert.options)) {
				prefs.users[email].options = alert.options;
			}
			prefs.users[email].alert = {
				keywords: alert.keywords,
				subjects: typeof alert.subjects === 'string' ? alert.subjects : '',
				frequency: alert.frequency,
				options: prefs.users[email].options || null,
				savedAt: new Date().toISOString(),
				lastSentAt: existingAlert.lastSentAt || null,
				lastSendStatus: existingAlert.lastSendStatus || null,
				lastSendError: existingAlert.lastSendError || null,
				lastEventSignature: existingAlert.lastEventSignature || null,
				deliveryHistory: Array.isArray(existingAlert.deliveryHistory) ? existingAlert.deliveryHistory : []
			};
			prefs.users[email].updatedAt = new Date().toISOString();
			writeSubscriberPreferences(prefs);
			res.status(200).json({ message: 'Alert saved successfully.' });
		} catch (error) {
			console.error('Failed to save alert:', error.message);
			res.status(500).json({ message: 'Failed to save alert.' });
		}
	});

	// New endpoint for adding a customer
	router.post('/api/add-customer', async function (req, res) {
		try {
			const { firstName, lastName, email, password } = req.body;
	
			if (!firstName || !lastName || !email || !password) {
				return res.status(400).json({
					status: 'fail',
					message: 'All fields are required'
				});
			}
	
			const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
			if (!emailRegex.test(email)) {
				return res.status(400).json({
					status: 'fail',
					message: 'Invalid email format'
				});
			}
	
			var connection = db.getPool();
			connection.query(
				'SELECT email FROM dc.users WHERE email = ?',
				[email],
				function (err, results) {
					if (err) {
						console.error('Database error:', err);
						return res.status(500).json({
							status: 'error',
							message: 'Database error'
						});
					}
	
					if (results.length > 0) {
						return res.status(400).json({
							status: 'fail',
							message: 'Email already exists'
						});
					}
	
					// ✅ Sync salt + hash — NO duplicate declarations
					const salt = bcrypt.genSaltSync(10);
					const hash = bcrypt.hashSync(password, salt);
	
					connection.query(
						'INSERT INTO dc.users (firstName, lastName, email, password, salt, isVerified, previouslyVerified) VALUES (?, ?, ?, ?, ?, ?, ?)',
						[firstName, lastName, email, hash, salt, 0, 0],
						function (err, result) {
							if (err) {
								console.error('Error creating user:', err);
								logAdminAction({
									actor: getActor(req),
									action: 'customer_create',
									targetType: 'user',
									target: email || '',
									status: 'failed',
									details: err.message || 'Create user failed'
								});
								return res.status(500).json({
									status: 'error',
									message: 'Failed to create user'
								});
							}

							logAdminAction({
								actor: getActor(req),
								action: 'customer_create',
								targetType: 'user',
								target: email,
								status: 'success',
								details: 'Customer account created'
							});
	
							return res.status(200).json({
								status: 'success',
								message: 'User created successfully'
							});
						}
					);
				}
			);
		} catch (error) {
			console.error('Server error:', error);
			return res.status(500).json({
				status: 'error',
				message: 'Server error'
			});
		}
	});

	return router;
}

var genRandomString = function (length) {
	return crypto.randomBytes(Math.ceil(length / 2))
		.toString('hex') /** convert to hexadecimal format */
		.slice(0, length);   /** return required number of characters */
};

module.exports = createRouter;
