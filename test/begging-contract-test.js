const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("BeggingContract", function () {
  let BeggingContract;
  let beggingContract;
  let owner;
  let donor1;
  let donor2;
  let addrs;

  // Deploy a new contract before each test
  beforeEach(async function () {
    [owner, donor1, donor2, ...addrs] = await ethers.getSigners();

    BeggingContract = await ethers.getContractFactory("BeggingContract");
    beggingContract = await BeggingContract.deploy();
    // await beggingContract.deployed(); // Note: .deployed() is deprecated
  });

  describe("Deployment", function () {
    it("Should set the right owner", async function () {
      expect(await beggingContract.owner()).to.equal(owner.address);
    });
  });

  describe("Donations", function () {
    it("Should allow users to donate Ether and update balances", async function () {
      const donationAmount = ethers.parseEther("1.0");

      // Donor1 makes a donation
      await expect(
        beggingContract.connect(donor1).donate({ value: donationAmount })
      )
        .to.emit(beggingContract, "Donation")
        .withArgs(donor1.address, donationAmount);

      // Check contract balance
      const contractBalance = await ethers.provider.getBalance(
        await beggingContract.getAddress()
      );
      expect(contractBalance).to.equal(donationAmount);

      // Check donor1's donation amount using the getter function
      const donor1Donation = await beggingContract.getDonation(donor1.address);
      expect(donor1Donation).to.equal(donationAmount);
    });

    it("Should fail if donation amount is zero", async function () {
      await expect(
        beggingContract.connect(donor1).donate({ value: 0 })
      ).to.be.revertedWith("Donation must be greater than zero.");
    });

    it("Should accumulate donations from the same user", async function () {
      const donation1 = ethers.parseEther("0.5");
      const donation2 = ethers.parseEther("0.5");

      await beggingContract.connect(donor1).donate({ value: donation1 });
      await beggingContract.connect(donor1).donate({ value: donation2 });

      const totalDonation = await beggingContract.getDonation(donor1.address);
      expect(totalDonation).to.equal(ethers.parseEther("1.0"));
    });
  });

  describe("Withdrawals", function () {
    const donationAmount = ethers.parseEther("2.0");

    beforeEach(async function () {
      // Have donor1 send 2 ETH to the contract before each withdrawal test
      await beggingContract.connect(donor1).donate({ value: donationAmount });
    });

    describe("withdrawAll()", function () {
      it("Should allow the owner to withdraw all funds", async function () {
        const ownerBalanceBefore = await ethers.provider.getBalance(
          owner.address
        );

        const tx = await beggingContract.connect(owner).withdrawAll();
        const receipt = await tx.wait();
        const gasUsed = receipt.gasUsed * receipt.gasPrice;

        const ownerBalanceAfter = await ethers.provider.getBalance(
          owner.address
        );

        // Owner's balance should increase by the donation amount, minus gas fees
        expect(ownerBalanceAfter).to.equal(
          ownerBalanceBefore + donationAmount - gasUsed
        );

        // Contract balance should be zero
        const contractBalance = await ethers.provider.getBalance(
          await beggingContract.getAddress()
        );
        expect(contractBalance).to.equal(0);
      });

      it("Should fail if a non-owner tries to withdrawAll", async function () {
        await expect(
          beggingContract.connect(donor1).withdrawAll()
        ).to.be.revertedWith("Only the owner can call this function.");
      });

      it("Should fail to withdrawAll if balance is zero", async function () {
        // First, withdraw everything
        await beggingContract.connect(owner).withdrawAll();
        // Then, try to withdraw again
        await expect(
          beggingContract.connect(owner).withdrawAll()
        ).to.be.revertedWith("No funds to withdraw.");
      });
    });

    describe("withdrawAmount()", function () {
      it("Should allow the owner to withdraw a specific amount", async function () {
        const withdrawAmount = ethers.parseEther("0.5");
        const ownerBalanceBefore = await ethers.provider.getBalance(
          owner.address
        );

        const tx = await beggingContract
          .connect(owner)
          .withdrawAmount(withdrawAmount);
        const receipt = await tx.wait();
        const gasUsed = receipt.gasUsed * receipt.gasPrice;

        const ownerBalanceAfter = await ethers.provider.getBalance(
          owner.address
        );

        // Check owner's balance
        expect(ownerBalanceAfter).to.equal(
          ownerBalanceBefore + withdrawAmount - gasUsed
        );

        // Check contract's remaining balance
        const contractBalance = await ethers.provider.getBalance(
          await beggingContract.getAddress()
        );
        expect(contractBalance).to.equal(donationAmount - withdrawAmount);
      });

      it("Should fail if a non-owner tries to withdrawAmount", async function () {
        const withdrawAmount = ethers.parseEther("0.5");
        await expect(
          beggingContract.connect(donor1).withdrawAmount(withdrawAmount)
        ).to.be.revertedWith("Only the owner can call this function.");
      });

      it("Should fail if withdrawAmount is zero", async function () {
        await expect(
          beggingContract.connect(owner).withdrawAmount(0)
        ).to.be.revertedWith("Withdraw amount must be greater than zero.");
      });

      it("Should fail if withdrawAmount exceeds contract balance", async function () {
        const withdrawAmount = ethers.parseEther("3.0"); // More than the 2 ETH donated
        await expect(
          beggingContract.connect(owner).withdrawAmount(withdrawAmount)
        ).to.be.revertedWith("Insufficient balance for the requested amount.");
      });
    });
  });
});
