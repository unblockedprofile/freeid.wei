# Verify the FreeID contract

Start with the [Ethereum Mainnet creation transaction](https://etherscan.io/tx/0x0e5a3488864f258e575dff2bdbbe06c8eaf9c329185c80617f8813eb3d106bd7). Check that it succeeded and created `0xeBEd7d61fB58977923652075F7892D967dc4CA2B`. The receipt ties the transaction to the address. The input data lets you check the source.

## Compare the source with the transaction

1. Read [FreeId.sol](FreeId.sol). The [Solidity Standard JSON input](standard-input.json) embeds this exact source as `FreeId.sol` and the OpenZeppelin Contracts 5.6.1 imports. Each source retains its license identifier.
2. Compile the JSON with Solidity `v0.8.39+commit.ce47f2c8`. The JSON specifies the Cancun EVM, optimizer enabled with 200 runs and the default compilation pipeline. Use the original file paths and contents, including line endings.
3. Take the **creation bytecode** from `contracts["FreeId.sol"].FreeId.evm.bytecode.object` and append the [ABI-encoded constructor argument](constructor-arguments.txt). This is the sponsor address `0x64a91b0EdAD533D2af41335250165205B535339F` padded to 32 bytes.
4. Compare the result with the full hexadecimal **Input Data** on the creation transaction. Ignore the optional `0x` prefix and letter case. The expected length is 5,534 bytes. The Keccak-256 hash of those bytes is `0xa38a31d18d1192d1d1f41d0160e00b90181ab3cf325104833903b14ace22d202`.

## Run the comparison locally

With Node.js and `solc` version `0.8.39` installed, save the transaction’s raw hex input as `creation.txt` outside the repository. From the repository root, run the command below with the path to that file. The checker runs offline and needs no wallet or RPC key.

```sh
node contracts/verify.cjs ../creation.txt
```

The checker compares the standalone source with the JSON, compiles the embedded sources, checks the constructor argument and compares every byte with the input you supplied. Verify the receipt address separately.

## Explorer verification

For a source submission, select **Solidity (Standard-Json-Input)**, compiler `v0.8.39+commit.ce47f2c8`, contract `FreeId.sol:FreeId` and license MIT. Use the [standard input](standard-input.json) and the [constructor argument](constructor-arguments.txt) if requested. The explorer’s code page shows its current verification status.

A source match establishes which code produced the deployment. It does not establish the identity of a website or review the sponsor service. Use the [website checks](../README.md#check-the-website-before-signing) separately.
