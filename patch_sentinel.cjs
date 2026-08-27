const fs = require('fs');

const path = 'public/sentinel.js';
let code = fs.readFileSync(path, 'utf8');

code = code.replace(
  /pairNodeBtn\.addEventListener\('click', \(\) => \{/,
  `pairNodeBtn.addEventListener('click', async () => {`
);

code = code.replace(
  /const offer = meshManager\.createPairingOffer\(\);/,
  `const offer = await meshManager.createPairingOffer();`
);

code = code.replace(
  /submitAnswerBtn\.addEventListener\('click', \(\) => \{/,
  `submitAnswerBtn.addEventListener('click', async () => {`
);

code = code.replace(
  /meshManager\.acceptPairingAnswer\(answerStr\);/,
  `await meshManager.acceptPairingAnswer(answerStr);`
);

fs.writeFileSync(path, code);
