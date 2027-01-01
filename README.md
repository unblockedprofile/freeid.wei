# FreeID.wei

FreeID lets an eligible wallet claim a free `.id.wei` name on Ethereum Mainnet. You sign a message for one name. The sponsor pays the gas and the contract transfers the name to your wallet.

## Look up the contract

Search Etherscan for **`0xeBEd7d61fB58977923652075F7892D967dc4CA2B`** on Ethereum Mainnet (chain ID 1). Compare the full address with the one on the claim page and in your wallet.

- [Contract address and transactions](https://etherscan.io/address/0xeBEd7d61fB58977923652075F7892D967dc4CA2B)
- [Contract code on Etherscan](https://etherscan.io/address/0xeBEd7d61fB58977923652075F7892D967dc4CA2B#code) · [Solidity source in this repo](contracts/FreeId.sol)
- [Deployment transaction](https://etherscan.io/tx/0x0e5a3488864f258e575dff2bdbbe06c8eaf9c329185c80617f8813eb3d106bd7) · [Reproduce the deployment bytecode](contracts/VERIFY.md)

The deployment receipt should show the contract above and the deployer `0xeb9cAC66a9334f26B7bA4488A3e725B9F7d394c9`. The sponsor that sends claims is `0x64a91b0EdAD533D2af41335250165205B535339F`. You can check the sponsor independently by reading `sponsor()` on the contract.

## Check the website before signing

Choose a browser wallet or WalletConnect. Connecting shares your account address. Check the name and review the recipient, contract and expiry. Only **Claim** requests your signature.

A copy of the page can display the right address. Check the actual wallet prompt and compare the website files with the [reference copy](ipfs/) using the [SHA-256 checksums](SHA256SUMS).

1. Check the exact site address. For a gateway, check which name it resolves. The default profile linked on the page is the website assigned to a newly claimed name.
2. Check the [public configuration](ipfs/config.js). The page sends the signed claim to `https://ubnet.work/claim` and uses the FreeID contract above.
3. Expect a typed message named `Claim` with domain `FreeID`, version `1`, chain ID `1` and the full contract address above. Check that `recipient` is your wallet, `label` is the name you chose without `.id.wei`, and `deadline` matches the Unix timestamp shown beside the UTC expiry in the preview. The preview expires ten minutes after the availability check. [Message format](ipfs/claim.js) · [Signing flow](ipfs/app.js)
4. Cancel if the prompt differs or asks you to send funds, approve tokens, sign a transaction or share a recovery phrase. The sponsor submits the transaction.

To compare the site, save the original response bodies for `index.html` and its six scripts and the wallet connector loaded when you open the picker from the browser’s Network panel. Compare each file’s SHA-256 with the corresponding entry in [SHA256SUMS](SHA256SUMS). On Windows, use `Get-FileHash -Algorithm SHA256 .\app.js`. A match covers those exact files. The sponsor service runs separately.

The site uses the [UBNet Wallet 2.7.6 bundle](ipfs/vendor/ubnet-wallet-2.7.6.js) from the [default Wei profile](https://github.com/unblockedprofile/default-wei-template) for browser wallet discovery and WalletConnect. Its project ID is public. See the [dependency notices](ipfs/vendor/wallet-LICENSES.md).

## What the contract does

The sponsor alone can call `claim`. The contract checks your signature, the deadline and whether the wallet has already claimed. It registers the label under `id.wei`, sets the default profile, transfers the name and checks the owner, resolved address and website record. If any check fails, the transaction reverts.

The contract records one successful claim per wallet, even after a transfer. The site and sponsor service also check whether your wallet already owns an `.id.wei` name. Availability and sponsorship depend on the registrar and the service.

After a claim, search the transaction hash on Etherscan. Check that the sender is the sponsor, the destination is FreeID, the transaction succeeded and the `Registered` event names your wallet and label. You can also look up the name in the [registry](https://etherscan.io/address/0x0000000000696760e15f265e828db644a0c242eb) using the token ID from the event.

FreeID is an independent community project by the Unblockedprofile team.
