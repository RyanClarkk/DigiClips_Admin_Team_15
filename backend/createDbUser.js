const readline = require('readline');
let Admin;
let Role;
let db;

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function ask(question) {
  return new Promise((resolve) => rl.question(question, (answer) => resolve(answer.trim())));
}

async function run() {
  try {
    console.log('Create a new admin login user (stored in dc.Admins)');
    console.log('Step 1: Enter first name');

    const firstName = await ask('First Name: ');
    console.log('Step 2: Enter last name');
    const lastName = await ask('Last Name: ');
    console.log('Step 3: Enter email');
    const email = await ask('Email: ');
    console.log('Step 4: Enter password');
    const password = await ask('Password: ');
    console.log('Step 5: Choose role');
    // Suppress noisy dependency deprecation warnings for this CLI flow.
    process.noDeprecation = true;
    ({ Admin, Role } = require('./src/admin'));
    db = require('./src/dbconnect');
    const roles = await Role.loadList();
    if (!roles || roles.length === 0) {
      throw new Error('No roles found in dc.AdminRoles.');
    }
    console.log('Available roles:');
    roles.forEach((r) => console.log(`- ${r.id}: ${r.name}`));

    const roleInput = await ask('Role ID: ');
    const role = Number(roleInput);
    const roleExists = roles.some((r) => r.id === role);

    if (!firstName || !lastName || !email || !password) {
      throw new Error('All fields are required: firstName, lastName, email, password.');
    }

    if (!Number.isInteger(role) || !roleExists) {
      throw new Error('Please enter a valid Role ID from the list above.');
    }

    console.log('\nReview:');
    console.log(`- First Name: ${firstName}`);
    console.log(`- Last Name: ${lastName}`);
    console.log(`- Email: ${email}`);
    console.log(`- Role ID: ${role}`);
    const confirm = (await ask('Type YES to create this user: ')).trim().toLowerCase();
    if (confirm !== 'yes') {
      console.log('Cancelled. No user was created.');
      return;
    }

    const result = await Admin.create(email, password, firstName, lastName, role);
    console.log(result.message || 'User created successfully.');
  } catch (error) {
    const message = error && error.message ? error.message : String(error);
    console.error('Failed to create user:', message);
    process.exitCode = 1;
  } finally {
    rl.close();
    try {
      if (db) db.getPool().end();
    } catch (e) {
      // no-op
    }
  }
}

run();
