const fs = require('fs');

const path = 'tests/sentinel/mesh_manager.test.js';
let code = fs.readFileSync(path, 'utf8');

code = code.replace(
  /test\('Creates and accepts compressed SDP pairing offers and answers', \(\) => \{/,
  `test('Creates and accepts compressed SDP pairing offers and answers', async () => {`
);

code = code.replace(
  /const offer = master\.createPairingOffer\('sensor_01'\);/,
  `const offer = await master.createPairingOffer('sensor_01');`
);

code = code.replace(
  /const answer = sensor\.acceptPairingOffer\(offer\.compressedStr\);/,
  `const answer = await sensor.acceptPairingOffer(offer.compressedStr);`
);

code = code.replace(
  /const result = master\.acceptPairingAnswer\(answer\.compressedAnswerStr\);/,
  `const result = await master.acceptPairingAnswer(answer.compressedAnswerStr);`
);

fs.writeFileSync(path, code);
