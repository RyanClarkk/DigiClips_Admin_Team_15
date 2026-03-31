const express = require('express');
const { SESClient, SendEmailCommand } = require('@aws-sdk/client-ses');
const crypto = require('crypto');
const log = console.log




// this is not the most secure thing, but it's better than storing the creds in plaintext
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




// params: {recipients: [str], subject: str, body: str}
async function send_email(params){
    const client = new SESClient(creds)
    cmd = new SendEmailCommand({
        Source: "digiclipsemail@gmail.com",
        Destination: {ToAddresses: params['recipients']},
        Message: {
            Subject: { Data: params['subject'] },
            Body: { Text: { Data: params['body'] } }
        }
    })
    try {
        const data = await client.send(cmd)
        log('Sent email successfully: ', data)
    } catch (err) {
        log('Error sending email: ', err)
    }
    // pass
}

// This is a temporary function with hardcoded email send for testing.
// params should be an object with {err_level: int, machine_name: str, err_message: str}
async function send_error_email(params) {
    const emailParams = {
        recipients: ['tbd@example.com'],
        subject: `Error ${params.Severity} on ${params.Hostname}`,
        body: params.Description
    }
    await send_email(emailParams)
}



module.exports = { send_email };



