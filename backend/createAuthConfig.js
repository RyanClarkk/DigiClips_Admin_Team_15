

const bcrypt = require('bcryptjs');
const saltRounds = 10;

const readline = require("readline");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});
const fs = require('fs');

rl.question("Enter Email: ", function(username) {
    rl.question("Enter Password: ", function(password) {
        bcrypt.genSalt(5, function(err, salt) {
          bcrypt.hash(password, salt, function(err, hash) {
            if (err) return console.log(err);
              var credentials = {
                email : username,
                password : hash
              }
		if (fs.existsSync('.config.js')) {
			//file exists
			const existingCred = require('./.config');
			let alreadyExists = false;
			for (let i = 0; i < existingCred.database.arr.length; i++) {
				let elem = existingCred.database.arr[i];
				console.log(elem.email);
				if (elem.email === username) {
					console.log("found");
					elem.password = hash;
					alreadyExists = true;
					break;
				}
			}
			if (!alreadyExists) {
				existingCred.database.arr.push(credentials);
			}
			credentials = existingCred;
		}
		else {
			credentials = { database: { arr: [credentials] } };
		}
			  
              var fileContent =`var credentials = ${JSON.stringify(credentials)}

module.exports = credentials
`

  
              fs.writeFile('.config.js', fileContent, function (err2) {
                if (err2) return console.log(err2);
                console.log("Wrote email and hashed password to .config file")
                rl.close();
              });
              console.log(credentials)
          });
        });
    });
});

rl.on("close", function() {
    process.exit(0);
});
