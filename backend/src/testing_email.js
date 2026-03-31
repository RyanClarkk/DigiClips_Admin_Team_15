const log = console.log

const readline = require('readline');
const { SESClient, SendEmailCommand } = require('@aws-sdk/client-ses');

const crypto = require('crypto');


const encrypted_creds = {
  region: "us-east-2",
  credentials: {
    accessKeyId: "e8b23045b4315e4fd72e5d64ffa175043514d510373730a7a0ee7e2285105865",
    secretAccessKey: "68204b8604c3b0f38281f951ec1f79b83d1e5e33271a42558ea9e7a01b9376ec85daf96a3d3cc916779cc592b58d62f1"
  },
  key: Buffer.from([
    179, 142, 98, 219, 83, 105, 246, 240,
    230, 23, 91, 162, 37, 58, 144, 222,
    69, 83, 7, 10, 109, 76, 120, 241,
    146, 214, 115, 121, 141, 177, 169, 221
  ]),
  iv: Buffer.from([
    195, 213, 213, 3, 116, 200, 236, 184,
    137, 212, 127, 91, 24, 180, 145, 198
  ])
};


// const key = Buffer.from(encrypted_creds.key.data);
const key = encrypted_creds.key;
const iv =  encrypted_creds.iv;
// const iv = Buffer.from(encrypted_creds.iv.data);

function decrypt(hex) {
    const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
    const decrypted = Buffer.concat([decipher.update(Buffer.from(hex, 'hex')), decipher.final()]);
    return decrypted.toString();
}

const creds = {
    region: encrypted_creds.region,
    credentials: {
        accessKeyId: decrypt(encrypted_creds.credentials.accessKeyId),
        secretAccessKey: decrypt(encrypted_creds.credentials.secretAccessKey),
    }
};




regions = [ // each region will cause an error, but they are differnt
    'us-east-1', // error: not allowed to send from digiclipsemail@gmail.com
    'us-east-2', // error: not allowed to send from digiclipsemail@gmail.com
    'us-west-1', // error: not allowed to send to jbcohen4@asu.edu
    'us-west-2', // error: sending paused for this account
    'us-west-3', // error: sending paused for this account
]

log(`running with region:`, creds.region)

const client = new SESClient(creds);

const command = new SendEmailCommand({
    // Source: "digiclipsemail@gmail.com",
    Source: "jbcohen4@asu.edu",
    Destination: { ToAddresses: ["jbcohen4@asu.edu"] },
    // Destination: { ToAddresses: ["digiclipsemail@gmail.com"] },
    Message: {
        Subject: { Data: "Test Email" },
        Body: { Text: { Data: "This is a test" } }
    }
});

async function try_email(){
    try {
        const data = await client.send(command)
        log('Success: ', data)
    } catch (err) {
        log('Error: ', err)
    } finally {
        process.exit(0)
    }
}

try_email()
