/**
 * VitalityEconomy - Economy integration for vitality system
 * Handles consumable purchases, hospital costs, and tax routing via existing pipeline
 */

const { storage } = require('../../server/storage');
const vitalityConfig = require('../../config/vitality.config');
const VitalityService = require('./VitalityService');
const VitalityValidators = require('./VitalityValidators');

class VitalityEconomy {
  constructor() {
    this.config = vitalityConfig;
    this.burnMechanicsService = null;
  }

  /**
   * Initialize economy service with burn mechanics
   * @param {Object} client - Discord client with services
   */
  async initialize(client) {
    if (client && client.burnMechanicsService) {
      this.burnMechanicsService = client.burnMechanicsService;
      console.log('✅ VitalityEconomy initialized with BurnMechanicsService');
    }
  }

  /**
   * Convert USD to VXM using current peg rate
   * @param {number} usdAmount - Amount in USD
   * @returns {Promise<number>} Amount in VXM
   */
  async convertUSDtoVXM(usdAmount) {
    try {
      // Get current VXM price from price service
      const priceService = require('../../services/priceService');
      const vxmPriceUSD = await priceService.getVexiumPrice();
      
      if (vxmPriceUSD && vxmPriceUSD > 0) {
        return Math.ceil(usdAmount / vxmPriceUSD);
      }
      
      // Fallback: Use $0.001 per VXM
      return Math.ceil(usdAmount / 0.001);
    } catch (error) {
      console.error('Error converting USD to VXM:', error);
      // Fallback
      return Math.ceil(usdAmount / 0.001);
    }
  }

  /**
   * Purchase consumable item
   * @param {number} userId - Internal user ID
   * @param {string} itemKey - Item key from config
   * @param {Object} interaction - Discord interaction
   * @returns {Promise<Object>} Purchase result
   */
  async purchase(userId, itemKey, interaction) {
    try {
      // Get item config
      const item = this.config.items[itemKey];
      if (!item) {
        throw new Error(`Invalid item: ${itemKey}`);
      }

      // Convert price to VXM
      const costVXM = await this.convertUSDtoVXM(item.costUSD);

      // Get user wallet
      const wallet = await storage.getWallet(userId);
      const balance = parseFloat(wallet?.balance || 0);

      // Get user vitals
      const vitals = await VitalityService.get(userId);

      // Validate purchase
      const validation = VitalityValidators.validateItemPurchase(itemKey, balance, costVXM, vitals);
      if (!validation.valid) {
        return {
          success: false,
          errors: validation.errors
        };
      }

      // Execute transaction with fees via burn mechanics
      const totalCost = costVXM;
      let feeResult = { feeBreakdown: { netAmount: totalCost } };
      
      if (this.burnMechanicsService) {
        feeResult = await this.burnMechanicsService.executeTransactionFees(
          totalCost,
          userId,
          'vitality_purchase',
          `Purchased ${item.name}`
        );
      }

      // Deduct from wallet
      const newBalance = balance - totalCost;
      await storage.updateWallet(userId, { balance: newBalance.toString() });

      // Apply item effects to vitals
      const deltaObj = {};
      if (item.hunger) deltaObj.hunger = item.hunger;
      if (item.thirst) deltaObj.thirst = item.thirst;
      if (item.sleep) deltaObj.sleep = item.sleep;
      if (item.hygiene) deltaObj.hygiene = item.hygiene;
      if (item.mental) deltaObj.mental = item.mental;

      const updatedVitals = await VitalityService.applyDelta(userId, deltaObj);

      // Log transaction
      await storage.createTransaction({
        fromUserId: userId,
        toUserId: null,
        amount: totalCost.toString(),
        type: 'purchase',
        status: 'completed',
        description: `Vitality: ${item.name}`,
        timestamp: new Date()
      });

      return {
        success: true,
        item,
        cost: totalCost,
        feeBreakdown: feeResult.feeBreakdown,
        vitals: updatedVitals,
        newBalance
      };
    } catch (error) {
      console.error('Error in vitality purchase:', error);
      throw error;
    }
  }

  /**
   * Calculate NPC hospital revival cost
   * @param {number} userId - Internal user ID
   * @param {Object} vitals - User vitals
   * @returns {Promise<number>} Revival cost in VXM
   */
  async calculateNPCRevivalCost(userId, vitals) {
    try {
      const baseCost = this.config.hospital.npc.base;
      
      // Calculate wealth-based scaling
      const wallet = await storage.getWallet(userId);
      const bankAccount = await storage.getBankingAccount(userId);
      
      const walletBalance = parseFloat(wallet?.balance || 0);
      const bankBalance = parseFloat(bankAccount?.balance || 0);
      const totalWealth = walletBalance + bankBalance;
      
      const wealthScale = totalWealth * this.config.hospital.npc.wealthScalePct;
      const totalCost = baseCost + wealthScale;

      // Apply insurance discount if applicable
      if (vitals.insured && this.config.hospital.insurance.enabled) {
        const copayPct = this.config.hospital.insurance.reviveCopayPct;
        return Math.ceil(totalCost * copayPct);
      }

      return Math.ceil(totalCost);
    } catch (error) {
      console.error('Error calculating NPC revival cost:', error);
      return this.config.hospital.npc.base;
    }
  }

  /**
   * Execute NPC hospital revival
   * @param {number} userId - Internal user ID
   * @param {Object} interaction - Discord interaction
   * @returns {Promise<Object>} Revival result
   */
  async hospitalReviveNPC(userId, interaction) {
    try {
      const vitals = await VitalityService.get(userId);
      const cost = await this.calculateNPCRevivalCost(userId, vitals);

      // Get user wallet
      const wallet = await storage.getWallet(userId);
      const balance = parseFloat(wallet?.balance || 0);

      // Validate revival
      const validation = VitalityValidators.validateHospitalRevival(vitals, balance, cost, 'npc');
      if (!validation.valid) {
        return {
          success: false,
          errors: validation.errors
        };
      }

      // Execute transaction with fees
      let feeResult = { feeBreakdown: { netAmount: cost } };
      
      if (this.burnMechanicsService) {
        feeResult = await this.burnMechanicsService.executeTransactionFees(
          cost,
          userId,
          'hospital_revival_npc',
          'NPC Hospital Revival'
        );
      }

      // Deduct from wallet
      const newBalance = balance - cost;
      await storage.updateWallet(userId, { balance: newBalance.toString() });

      // Reset vitals to safe baseline
      const resetVitals = {
        ...vitals,
        hunger: this.config.coma.vitalResetValue,
        thirst: this.config.coma.vitalResetValue,
        sleep: this.config.coma.vitalResetValue,
        hygiene: this.config.coma.vitalResetValue,
        mental: this.config.coma.vitalResetValue,
        status: 'Weakened',
        comaAt: null,
        lastHospitalAt: new Date().toISOString()
      };

      await VitalityService.save(userId, resetVitals);

      // Apply credit score penalty
      const bankAccount = await storage.getBankingAccount(userId);
      if (bankAccount) {
        const newCreditScore = Math.max(300, (bankAccount.creditScore || 600) - this.config.hospital.npc.creditPenalty);
        await storage.updateBankingAccount(userId, { creditScore: newCreditScore });
      }

      // Log transaction
      await storage.createTransaction({
        fromUserId: userId,
        toUserId: null,
        amount: cost.toString(),
        type: 'hospital_revival',
        status: 'completed',
        description: 'NPC Hospital Revival',
        timestamp: new Date()
      });

      return {
        success: true,
        cost,
        feeBreakdown: feeResult.feeBreakdown,
        vitals: resetVitals,
        newBalance,
        creditPenalty: this.config.hospital.npc.creditPenalty
      };
    } catch (error) {
      console.error('Error in NPC hospital revival:', error);
      throw error;
    }
  }

  /**
   * Execute player-to-player revival
   * @param {number} patientUserId - Patient's internal user ID
   * @param {number} doctorUserId - Doctor's internal user ID
   * @param {number} price - Agreed price in VXM
   * @param {Object} interaction - Discord interaction
   * @returns {Promise<Object>} Revival result
   */
  async hospitalRevivePlayer(patientUserId, doctorUserId, price, interaction) {
    try {
      // Validate price range
      const priceValidation = VitalityValidators.validatePlayerRevivalPrice(price);
      if (!priceValidation.valid) {
        return {
          success: false,
          errors: [priceValidation.error]
        };
      }

      const vitals = await VitalityService.get(patientUserId);
      const wallet = await storage.getWallet(patientUserId);
      const balance = parseFloat(wallet?.balance || 0);

      // Validate revival
      const validation = VitalityValidators.validateHospitalRevival(vitals, balance, price, 'player');
      if (!validation.valid) {
        return {
          success: false,
          errors: validation.errors
        };
      }

      // Calculate treasury skim (2% of transaction)
      const treasurySkimPct = this.config.hospital.playerRevive.treasurySkimPct;
      const treasuryAmount = Math.floor(price * treasurySkimPct);
      const doctorAmount = price - treasuryAmount;

      // Deduct from patient
      const newPatientBalance = balance - price;
      await storage.updateWallet(patientUserId, { balance: newPatientBalance.toString() });

      // Pay doctor
      const doctorWallet = await storage.getWallet(doctorUserId);
      const doctorBalance = parseFloat(doctorWallet?.balance || 0);
      const newDoctorBalance = doctorBalance + doctorAmount;
      await storage.updateWallet(doctorUserId, { balance: newDoctorBalance.toString() });

      // Send treasury skim
      if (treasuryAmount > 0 && this.burnMechanicsService) {
        await this.burnMechanicsService.executeTransactionFees(
          treasuryAmount,
          patientUserId,
          'hospital_revival_treasury',
          'Player Revival Treasury Skim'
        );
      }

      // Reset patient vitals
      const resetVitals = {
        ...vitals,
        hunger: this.config.coma.vitalResetValue,
        thirst: this.config.coma.vitalResetValue,
        sleep: this.config.coma.vitalResetValue,
        hygiene: this.config.coma.vitalResetValue,
        mental: this.config.coma.vitalResetValue,
        status: 'Weakened',
        comaAt: null,
        lastHospitalAt: new Date().toISOString()
      };

      await VitalityService.save(patientUserId, resetVitals);

      // Log transactions
      await storage.createTransaction({
        fromUserId: patientUserId,
        toUserId: doctorUserId,
        amount: price.toString(),
        type: 'hospital_revival',
        status: 'completed',
        description: 'Player-to-Player Hospital Revival',
        timestamp: new Date()
      });

      return {
        success: true,
        price,
        treasuryAmount,
        doctorAmount,
        vitals: resetVitals,
        newPatientBalance,
        doctorRepGain: this.config.hospital.playerRevive.repGain
      };
    } catch (error) {
      console.error('Error in player hospital revival:', error);
      throw error;
    }
  }

  /**
   * Purchase or renew insurance
   * @param {number} userId - Internal user ID
   * @returns {Promise<Object>} Insurance result
   */
  async purchaseInsurance(userId) {
    try {
      if (!this.config.hospital.insurance.enabled) {
        return {
          success: false,
          errors: ['Insurance is currently disabled.']
        };
      }

      const monthlyUSD = this.config.hospital.insurance.monthlyUSD;
      const costVXM = await this.convertUSDtoVXM(monthlyUSD);

      // Get user bank balance
      const bankAccount = await storage.getBankingAccount(userId);
      const balance = parseFloat(bankAccount?.balance || 0);

      if (balance < costVXM) {
        return {
          success: false,
          errors: [`Insufficient bank funds. Need ${costVXM.toLocaleString()} VXM in bank.`]
        };
      }

      // Deduct from bank
      const newBalance = balance - costVXM;
      await storage.updateBankingAccount(userId, { balance: newBalance.toString() });

      // Update vitals with insurance status
      const vitals = await VitalityService.get(userId);
      vitals.insured = true;
      vitals.insuranceRenewAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(); // 30 days
      await VitalityService.save(userId, vitals);

      // Log transaction
      await storage.createTransaction({
        fromUserId: userId,
        toUserId: null,
        amount: costVXM.toString(),
        type: 'insurance',
        status: 'completed',
        description: 'Vitality Insurance Premium',
        timestamp: new Date()
      });

      return {
        success: true,
        cost: costVXM,
        newBalance,
        renewAt: vitals.insuranceRenewAt
      };
    } catch (error) {
      console.error('Error purchasing insurance:', error);
      throw error;
    }
  }
}

module.exports = new VitalityEconomy();
