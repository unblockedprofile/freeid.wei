const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const solc = require('solc');

const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const input = require('./standard-input.json');
const sponsor = '64a91b0edad533d2af41335250165205b535339f';

function verify(file) {
  if (!file) throw new Error('Supply the file containing the creation transaction input.');
  const actual = fs.readFileSync(file, 'utf8').trim().replace(/^0x/i, '').toLowerCase();
  assert.match(actual, /^[0-9a-f]+$/, 'Expected raw hexadecimal transaction input.');
  assert.match(solc.version(), /^0\.8\.39\+commit\.ce47f2c8\b/, 'Use Solidity 0.8.39.');
  if (read('FreeId.sol') !== input.sources['FreeId.sol'].content) {
    throw new Error('FreeId.sol differs from the embedded source.');
  }
  const args = read('constructor-arguments.txt').trim();
  if (args !== sponsor.padStart(64, '0')) throw new Error('Unexpected constructor argument.');

  const result = JSON.parse(solc.compile(JSON.stringify(input)));
  const error = result.errors?.find(item => item.severity === 'error');
  if (error) throw new Error(error.formattedMessage);
  const code = result.contracts['FreeId.sol'].FreeId.evm.bytecode.object;
  if (actual !== code + args) throw new Error('Transaction input differs from the compiled contract and sponsor.');
  console.log('The compiled FreeId contract and sponsor match all bytes of the supplied input.');
}

try {
  verify(process.argv[2]);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
