// SPDX-License-Identifier: MIT
pragma solidity ^0.8.25;

import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";

interface IRegistrar {
    function register(uint256 parentId, string calldata label) external payable returns (uint256);
}

interface INameNFT {
    function ownerOf(uint256 id) external view returns (address);
    function resolve(uint256 id) external view returns (address);
    function contenthash(uint256 id) external view returns (bytes memory);
    function setContenthash(uint256 id, bytes calldata value) external;
    function safeTransferFrom(address from, address to, uint256 id) external;
}

contract FreeId is EIP712 {
    IRegistrar private constant REGISTRAR = IRegistrar(0x53745292f0d30d68204a63002C17bDa16C772bf7);
    INameNFT private constant REGISTRY = INameNFT(0x0000000000696760E15f265e828DB644A0c242EB);
    uint256 private constant PARENT = 0xcea9efa56b7c8a673303d04b917a7119a2a68f8c4803d8e6fd1c3a1f0d2e4ebe;
    bytes private constant WEBSITE = hex"e301017012203ed84ee2ded835f104c1f1714f641d5f5298ccd514edde0e354caf158b5fcf9c";
    bytes32 private constant CLAIM = keccak256("Claim(address recipient,string label,uint256 deadline)");

    address public immutable sponsor;
    mapping(address => bool) public claimed;
    event Registered(address indexed recipient, uint256 indexed id, string label);

    constructor(address payer) EIP712("FreeID", "1") {
        require(block.chainid == 1 && payer != address(0), "Invalid deployment");
        sponsor = payer;
    }

    function claim(address recipient, string calldata label, uint256 deadline, bytes calldata signature)
        external returns (uint256 id)
    {
        require(msg.sender == sponsor, "Sponsor only");
        require(!claimed[recipient] && block.timestamp <= deadline, "Used or expired");
        bytes32 request = keccak256(abi.encode(CLAIM, recipient, keccak256(bytes(label)), deadline));
        require(ECDSA.recover(_hashTypedDataV4(request), signature) == recipient, "Invalid signature");
        claimed[recipient] = true;

        id = REGISTRAR.register(PARENT, label);
        REGISTRY.setContenthash(id, WEBSITE);
        REGISTRY.safeTransferFrom(address(this), recipient, id);
        require(REGISTRY.ownerOf(id) == recipient && REGISTRY.resolve(id) == recipient, "Wrong recipient");
        require(keccak256(REGISTRY.contenthash(id)) == keccak256(WEBSITE), "Website missing");
        emit Registered(recipient, id, label);
    }

    function onERC721Received(address operator, address from, uint256, bytes calldata)
        external view returns (bytes4)
    {
        require(msg.sender == address(REGISTRY) && operator == address(REGISTRAR) && from == address(0), "Mint only");
        return this.onERC721Received.selector;
    }
}
