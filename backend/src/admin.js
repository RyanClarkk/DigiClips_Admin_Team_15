const db = require('./dbconnect.js');

const bcrypt = require('bcrypt');
const saltRounds = 10;

// Generic error if database query fails.
const error500 = {status: 500, message: "Failed to execute query"};

// API for making admin or role-related queries to the database.
// All functions are asynchronous and return a Promise:
//  Successful queries resolve with either the requested object or an object with the "message" field describing the result of the query.
//  Unsuccessful queries reject an error object with a "status" field containing the corresponding HTTP status code
//  and a "message" field describing the reason for the error.

class Admin {
    // Creates new admin data entry when used with unique email, for when a new administrator is added to the team.
    // Default role ID is 1 (Unauthorized).
    // Rejects if any required information is missing.

    static create(email, password, firstName, lastName, role = 1) {
        return new Promise(async (resolve, reject) => {
            if(!email) reject({status: 400, message: "Admin must have an email."});
            if(!password) reject({status: 400, message: "Admin must have a password."});
            if(!firstName) reject({status: 400, message: "Admin must have a first name."});
            if(!lastName) reject({status: 400, message: "Admin must have a last name."});

            var hash = await bcrypt.hash(password, saltRounds);
            
            db.getPool().query(
                "CALL dc.Insert_Admin(?, ?, ?, ?, ?, ?)",
                [email, hash, firstName, lastName, role, "active"],
                (error, result) => {
                    if(error) {
                        console.error(error);
                        reject(error500);
                        return;
                    }

                    resolve({
                        message: "Admin created successfully.",
                        result: result
                    });
                }
            );
        });
    }

    // Loads an admin's data from the database.
    // Rejects if no entry with the given email was found.

    static load(email) {
        return new Promise((resolve, reject) => {
            db.getPool().query(
                "CALL dc.Get_Admin(?)",
                [email],
                (error, result) => {
                    if(error) {
                        console.error(error);
                        reject(error500);
                        return;
                    }

                    var data = result[0][0];

                    if(!data) {
                        reject({status: 404, message: `No admin with email "${email}" found.`});
                        return;
                    }

                    resolve({
                        email: data.email,
                        password: data.password,
                        firstName: data.firstName,
                        lastName: data.lastName,
                        role: data.role
                    });
                }
            );
        });
    }

    // Load the role entry for the admin with a given email.
    // Rejects if no entry for the given role was found.

    static loadRole(email) {
        return new Promise((resolve, reject) => {
            db.getPool().query(
                "CALL dc.Get_Admin_Role_Data(?)",
                [email],
                (error, result) => {
                    if(error) {
                        console.error(error);
                        reject(error500);
                        return;
                    }

                    var data = result[0][0];

                    if(!data) {
                        reject({status: 404, message: `No role data for admin with email "${email}" found.`});
                        return;
                    }

                    resolve({
                        id: data.id,
                        name: data.name,
                        permissions: data.permissions
                    });
                }
            );
        });
    }

    // Loads all admin emails, names, and roles from the database. Used for superadmin management.

    static loadList() {
        return new Promise((resolve, reject) => {
            db.getPool().query(
                "CALL dc.Get_Admins()",
                (error, result) => {
                    if(error) {
                        console.error(error);
                        reject(error500);
                        return;
                    }

                    var admins = [];

                    result[0].forEach(function(data) {
                        admins.push({
                            email: data.email,
                            firstName: data.firstName,
                            lastName: data.lastName,
                            role: data.role
                        });
                    });

                    resolve(admins);
                }
            );
        });
    }

    // Check if the hash of the given password matches the admin's stored hash.

    static authenticate(email, password) {
        return new Promise((resolve, reject) => {
            var error403 = {status: 403, message: "Incorrect email or password."}
            Admin.load(email).then(
                async (admin) => {
                    var authenticated = await bcrypt.compare(password, admin.password);
                    
                    if(authenticated) resolve(admin);
                    else reject(error403);
                }
            ).catch(
                (error) => {
                    // Return identical error to an incorrect password if email is not found
                    // to prevent unauthorized reading of list of admin emails
                    if(error.status == 404) reject(error403);

                    // Forward error in other cases
                    else reject(error);
                }
            );
        });
    }

    // Hashes the given password and updates the corresponding admin's password entry in the database.

    static updatePassword(email, password) {
        return new Promise(async (resolve, reject) => {
            var hash = await bcrypt.hash(password, saltRounds);

            db.getPool().query(
                "CALL dc.Update_Admin_Password(?, ?)",
                [email, hash],
                (error, result) => {
                    if(error) {
                        console.error(error);
                        reject(error500);
                        return;
                    }

                    resolve({
                        message: "Password updated successfully.",
                        result: result
                    });
                }
            );
        });
    }

    // Sets an admin's role to the role with the given ID.

    static updateRole(email, id) {
        return new Promise((resolve, reject) => {
            db.getPool().query(
                "CALL dc.Update_Admin_Role(?, ?)",
                [email, id],
                (error, result) => {
                    if(error) {
                        console.error(error);
                        reject(error500);
                        return;
                    }

                    resolve({
                        message: "Role updated successfully.",
                        result: result
                    });
                }
            );
        });
    }

    // Removes all admin data for a particular administrator

    static delete(email) {
        return new Promise((resolve, reject) => {
            db.getPool().query(
                "CALL Delete_Admin(?)",
                [email],
                (error, result) => {
                    if(error) {
                        console.error(error);
                        reject(error500);
                        return;
                    }

                    resolve({
                        message: "Admin deleted successfully.",
                        result: result
                    });
                }
            );
        });
    }
}

class Role {
    // Creates a new role entry with a unique auto-incrementing ID and the given name and initial permissions.

    static create(name, permissions = "") {
        return new Promise((resolve, reject) => {
            if(!name) reject({status: 400, message: "Role must have a name."});

            db.getPool().query(
                "CALL Insert_AdminRole(?, ?)",
                [name, permissions],
                (error, result) => {
                    if(error) {
                        console.error(error);
                        reject(error500);
                        return;
                    }

                    resolve({
                        message: "Role created successfully.",
                        result: result
                    });
                }
            );
        });
    }

    // Loads role data for a given role ID.

    static load(id) {
        return new Promise((resolve, reject) => {
            db.getPool().query(
                "CALL Get_AdminRole(?)",
                [id],
                (error, result) => {
                    if(error) {
                        console.error(error);
                        reject(error500);
                        return;
                    }
                    
                    var data = result[0][0];

                    if(!data) {
                        reject({status: 404, message: `No role with ID "${id}" found.`});
                        return;
                    }

                    resolve({
                        id: data.id,
                        name: data.name,
                        permissions: data.permissions
                    });
                }
            );
        });
    }

    // Loads all role names and permissions from the database. Used for superadmin management.

    static loadList() {
        return new Promise((resolve, reject) => {
            db.getPool().query(
                "CALL dc.Get_AdminRoles()",
                (error, result) => {
                    if(error) {
                        console.error(error);
                        reject(error500);
                        return;
                    }
                    
                    var roles = [];

                    result[0].forEach(function(data) {
                        roles.push({
                            id: data.id,
                            name: data.name,
                            permissions: data.permissions
                        });
                    });

                    resolve(roles);
                }
            );
        });
    }

    // Check if a role has a given permission.

    static hasPermission(id, permission) {
        return new Promise((resolve, reject) => {
            if(id == 2) resolve(true); // Grant all permissions to super administrators

            Role.load(id).then(
                (role) => {
                    resolve(role.permissions.split(",").includes(permission));
                }
            ).catch(
                (error) => {
                    // Forward error
                    reject(error);
                }
            );
        });
    }

    // Update the name of a given role.

    static updateName(id, name) {
        return new Promise((resolve, reject) => {
            db.getPool().query(
                "CALL Update_AdminRole_Name(?, ?)",
                [id, name],
                (error, result) => {
                    if(error) {
                        console.error(error);
                        reject(error500);
                        return;
                    }

                    resolve({
                        message: "Role name updated successfully.",
                        result: result
                    });
                }
            );
        });
    }

    // Update the permissions for a given role.

    static updatePermissions(id, permissions) {
        return new Promise((resolve, reject) => {
            db.getPool().query(
                "CALL Update_AdminRole_Permissions(?, ?)",
                [id, permissions],
                (error, result) => {
                    if(error) {
                        console.error(error);
                        reject(error500);
                        return;
                    }

                    resolve({
                        message: "Role permissions updated successfully.",
                        result: result
                    });
                }
            );
        });
    }

    // Deletes the role with the given ID from the database.

    static delete(id) {
        return new Promise((resolve, reject) => {
            db.getPool().query(
                "CALL Delete_AdminRole(?)",
                [id],
                (error, result) => {
                    if(error) {
                        console.error(error);
                        reject(error500);
                        return;
                    }

                    resolve({
                        message: "Role deleted successfully.",
                        result: result
                    });
                }
            );
        });
    }
}

module.exports = {
    Admin, 
    Role
}
