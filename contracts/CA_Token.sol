// SPDX-License-Identifier: SEE LICENSE IN LICENSE
pragma solidity ^0.8.0;
  
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
  
contract CA_Token is ERC20, Ownable {
    constructor() ERC20("CA_Token", "CAT") Ownable(msg.sender) {
        _mint(msg.sender, 1000000 * 10 ** decimals());
    }

    // 仅合约所有者可增发
    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount * 10 ** decimals()); // amount 需包含小数位：如增发 1000 CAT -> 1000 * 10**decimals()
    }
}

