const express = require('express');
const bcrypt = require('bcryptjs');
const credentials = require('../.config')
const fs = require('fs');
var FormData = require('form-data');
var sessions = {}
var crypto = require('crypto');
const db = require('./dbconnect.js');
const multer = require("multer");
const FILE_PATH = './uploads/';

var storage = multer.diskStorage(
	{
		destination: FILE_PATH,
		filename: function (req, file, cb) {
			cb(null, file.originalname);
		}
	}
);
var upload = multer({ storage: storage });

function createRouter() {
	const router = express.Router();

	router.get('/test', function (req, res, next) {
		console.log(req.body)
		res.send("test")
	})
	router.post('/login', function (req, res, next) {
		//console.log(req.body)							//commented out for security purposes, credentials should not be logged in plaintext
		console.log(credentials)

		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		if (!emailRegex.test(req.body.email)) {
			res.status(400).json({
				status: 'fail',
				message: 'Invalid email format'
			});
			return;
		}
		
		let exists = false;
		let actual = {};
		for (let i = 0; i < credentials['database']['arr'].length; i++) {
			let elem = credentials['database']['arr'][i];
			console.log(elem.email);
			if (elem.email === req.body.email) {
				console.log("found");
				actual = elem;
				exists = true;
				break;
			}
		}
		if (!exists) {
			// Incorrect email
			console.log("Authentication failed");
			res.status(401).json({
					status: "fail",
					message: "Incorrect email or password."
			});
			return;
		}
		console.log("emails matched")
		bcrypt.compare(req.body.password, actual.password).then(function (result) {
			console.log(result)
			if (result) {
				let token = genRandomString(16)
				var now = new Date();
				sessions[req.body.email] = {
					token: token,
					created: now
				}
				let output = {
					email: req.body.email,
					firstName: "admin",
					lastName: "user",
					role: "admin",
					token: token
				}
				console.log("trying to send the output object")
				res.send(JSON.stringify(output))
			}
			else{
				// Incorrect password
				console.log("Authentication failed");
				res.status(401).json({
						status: "fail",
						message: "Incorrect email or password."
				});
				return;
			}
		})
	})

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
		console.log("/uploadTermsAndServices wont work offline");
		return res.status(500).json({ message: "Error deleting admins" });
		/*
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
		*/
	});

	router.post("/updateNewUsersVerified", function (req, res) {
		console.log("/updateNewUsersVerified wont work offline");
		return res.status(500).json({ message: "Error updating new verified" });
		/*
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
				console.log("here 55555");
				console.log(req.body.accounts);
				console.log("here 5");
				console.log(results);
				console.log("here 55");
				res.status(200).send(results)
			})
			.catch((error) => {
				console.log(error);
				res.status(500).send(error);
			});
			*/
	});

	router.delete('/api/admins/delete', (req, res) => {
		console.log("/api/admins/delete wont work offline");
		return res.status(500).json({ message: "Error deleting admins" });
		/*
		const adminEmails = req.body.adminEmails;
	
		console.log('Deleting admins with emails:', adminEmails);
	
		if (!adminEmails || adminEmails.length === 0) {
			return res.status(400).json({ message: "No admins provided for deletion" });
		}
	
		var connection = db.getPool();
		var query = "DELETE FROM dc.admins WHERE email IN (?)";
		
		connection.query(query, [adminEmails], function (err, result) {
			if (err) {
				console.error("Error deleting admins:", err);
				return res.status(500).json({ message: "Error deleting admins" });
			}
	
			console.log("Deleted admins:", result.affectedRows);
			res.status(200).json({ message: "Admins deleted successfully", deletedCount: result.affectedRows });
		});
		*/
	});

	router.post("/updateVerify", function (req, res) {
		console.log("/updateVerify wont work offline");
		return res.status(500).json({ message: "Error updating verified users" });
		/*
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
				res.status(200).send(results)
			})
			.catch((error) => {
				console.log(error);
				res.status(500).send(error);
			});
			*/
	});

	router.get("/admins", function (req, res) {
		// Ensure database connection is retrieved from the pool
		var connection = db.getPool();
		console.log("/admins");
		//test
		ret = {}
		ret['adminUsers'] = offlineAdminData;
		res.status(200).json(ret);
	});
	

	router.get("/filtered", function (req, res) {
		console.log("/filtered");
		var ret = {};
		ret['unverifiedUsers'] = offlineFilteredUnverifiedData;
		ret['verifiedUsers'] = offlineFilteredVerifiedData;
		//test
		res.status(200).send(ret);
	});

	return router;
}



var genRandomString = function (length) {
	return crypto.randomBytes(Math.ceil(length / 2))
		.toString('hex') /** convert to hexadecimal format */
		.slice(0, length);   /** return required number of characters */
};


module.exports = createRouter;


var offlineAdminData = [
    {
	  email: "BBConstructionCompany@builders.com",
	  firstName: "Bob", 
	  lastName: "Builder"
	},{
		email: "DJKeepItReal@notreal.com",
		firstName: "Dover", 
		lastName: "Johnson"
    },{
		email: "notmyemail@notreal.com",
		firstName: "Ima", 
		lastName: "Nobody"
	},{
		email: "JPsulli@notreal.com",
		firstName: "JP", 
		lastName: "Sulli"
	},{
		email: "LostBoys@notreal.com",
		firstName: "Peter", 
		lastName: "Pan"
	}
]

var offlineFilteredUnverifiedData = [
    {
	  email: "TMNTSplinter@builders.com",
	  firstName: "Leonardo", 
	  lastName: "Raphael",
	  isVerified: 1
	},{
		email: "GottaCatchEmAll@notreal.com",
		firstName: "Ash", 
		lastName: "Pikachu",
		isVerified: 1
    },{
		email: "WWJDHeIsRisen@notreal.com",
		firstName: "Matthew", 
		lastName: "Mark",
		isVerified: 0
	},{
		email: "WWJDHeIsRisen@notreal.com",
		firstName: "Luke", 
		lastName: "John",
		isVerified: 0
	}
]

var offlineFilteredVerifiedData = [
    {
	  email: "notBBConstructionCompany@builders.com",
	  firstName: "notBob", 
	  lastName: "notBuilder",
	  isVerified: 1
	},{
		email: "notDJKeepItReal@notreal.com",
		firstName: "notDover", 
		lastName: "notJohnson",
		isVerified: 1
    },{
		email: "notnotmyemail@notreal.com",
		firstName: "notIma", 
		lastName: "notNobody",
		isVerified: 0
	}
]