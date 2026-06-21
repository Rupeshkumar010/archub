// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ERC721URIStorage} from "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";

/// @title BadgeNFT
/// @notice Achievement badges. Users MINT THEM THEMSELVES via claim() (a real tx they
///         pay gas for), but only with a backend EIP-712 voucher proving eligibility.
///         This is "claim by transaction", not a server-side mint or a free button.
contract BadgeNFT is ERC721URIStorage, EIP712, Ownable {
    bytes32 private constant CLAIM_TYPEHASH =
        keccak256("Claim(address user,string badgeName,uint256 deadline)");

    address public voucherSigner; // your backend relayer address
    uint256 private _nextTokenId;
    mapping(address => mapping(bytes32 => bool)) private _hasBadge;
    mapping(uint256 => string) public tokenBadgeName;

    event BadgeMinted(address indexed user, uint256 indexed tokenId, string badgeName);

    constructor(address initialOwner, address _voucherSigner)
        ERC721("ArcHub Badge", "ARCB")
        EIP712("ArcHub Badge", "1")
        Ownable(initialOwner)
    {
        voucherSigner = _voucherSigner;
    }

    function setVoucherSigner(address s) external onlyOwner {
        voucherSigner = s;
    }

    /// @notice User-signed mint, authorized by a backend voucher.
    function claim(string calldata badgeName, uint256 deadline, bytes calldata signature)
        external
        returns (uint256 tokenId)
    {
        require(block.timestamp <= deadline, "voucher expired");
        bytes32 key = keccak256(bytes(badgeName));
        require(!_hasBadge[msg.sender][key], "badge already owned");

        bytes32 structHash = keccak256(abi.encode(CLAIM_TYPEHASH, msg.sender, key, deadline));
        address signer = ECDSA.recover(_hashTypedDataV4(structHash), signature);
        require(signer == voucherSigner, "invalid voucher");

        tokenId = _nextTokenId++;
        _hasBadge[msg.sender][key] = true;
        _safeMint(msg.sender, tokenId);
        tokenBadgeName[tokenId] = badgeName;
        emit BadgeMinted(msg.sender, tokenId, badgeName);
    }

    function hasBadge(address user, string calldata badgeName) external view returns (bool) {
        return _hasBadge[user][keccak256(bytes(badgeName))];
    }
}
