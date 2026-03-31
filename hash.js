const bcrypt = require("bcryptjs");

async function run() {
  const password = "Admin123!"; // CHANGE IF YOU WANT
  const hash = await bcrypt.hash(password, 10);
  console.log("Hashed password:", hash);
}

run();
