// "use strict";
// const AWSEmail = require('../AWSemail/ses-client');


// exports.sendEmailPendingUser = async function (email) {
// 	AWSEmail.sendEmailPlain(['maniswami23@gmail.com', 'bobshapiro40@gmail.com', 'hbremers@gmail.com'], 'DigiClips New User', 'There is a new user pending approval for the Digiclips Search Engine: ' + email);
// }

// exports.sendEmailRegistration = async function (email, isVerified, isAccountExist) {
// 	if (!isAccountExist) {
// 		AWSEmail.sendEmailPlain([email], 'DigiClips Login Change', 'An administrator for Digiclips has cleared your login. Please contact for further information');
// 	}
// 	else {
// 		if (isVerified == 1) {
// 			AWSEmail.sendEmailPlain([email], 'DigiClips Login Verified', 'Congratulations, this account has been verified. You may now login to the search engine');
// 		}
// 		else {
// 			AWSEmail.sendEmailPlain([email], 'DigiClips Login Not Verified', 'An administrator for Digiclips has blocked your login. Please contact for further information');
// 		}
// 	}
// };
