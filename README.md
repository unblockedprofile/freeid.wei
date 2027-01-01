# FreeID.wei

FreeID helps eligible wallets claim one free `.id.wei` name on Ethereum Mainnet. The wallet signs a message for the chosen name. The sponsor pays the gas, and the FreeID contract registers the name, sets the default Wei profile and transfers ownership to the wallet.

## Preview locally

Serve the [ipfs folder](ipfs/) with a static HTTP server. For example, run `python -m http.server 8000 --bind 127.0.0.1 --directory ipfs` from the repository root and open http://127.0.0.1:8000/. The page loads without a build step. Checking a name requires a browser wallet connected to Ethereum Mainnet. Confirming a claim requests a real sponsored registration.

## Publish the site

1. Download the repository ZIP and extract it.
2. Upload the [ipfs folder](ipfs/) as a directory, with `index.html` at its root. Keep the JavaScript files together.
3. Open the directory through your IPFS gateway. For sponsored claims, the service must accept the exact HTTPS origin that serves the page.

## Configuration

[config.js](ipfs/config.js) holds the public claim endpoint, Mainnet contract address and Dashboard URL. The contract fixes the default profile. The page checks ownership, the resolved address and the website record after confirmation.

Keep the sponsor service, signing key, private RPC settings and database on the server. This repository contains the browser app and its local [ethers 6.16.0 dependency](ipfs/ethers-LICENSE.md).

FreeID is an independent community app developed by the Unblockedprofile team.
