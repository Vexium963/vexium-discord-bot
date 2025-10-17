const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const { storage } = require('../server/storage');
const { VitalityService, VitalityEffects, VitalityValidators } = require('../utils/vitality');
const vitalityConfig = require('../config/vitality.config');
const SafeInteractionHandler = require('../utils/safeInteraction');

// Helper function to convert USD to VXM
async function convertUSDtoVXM(usdAmount) {
    try {
        const priceService = require('../services/priceService');
        const vxmPriceUSD = await priceService.getVexiumPrice();
        
        if (vxmPriceUSD && vxmPriceUSD > 0) {
            return Math.ceil(usdAmount / vxmPriceUSD);
        }
        
        // Fallback: Use $0.001 per VXM
        return Math.ceil(usdAmount / 0.001);
    } catch (error) {
        console.error('Error converting USD to VXM:', error);
        return Math.ceil(usdAmount / 0.001);
    }
}

// Helper function to calculate NPC revival cost
async function calculateNPCRevivalCost(userId, vitals) {
    const baseUSD = vitalityConfig.hospital.npc.baseCostUSD;
    const baseVXM = await convertUSDtoVXM(baseUSD);
    
    // Apply insurance discount if applicable
    if (vitals.insured) {
        return Math.ceil(baseVXM * vitalityConfig.hospital.insurance.reviveCopayPct);
    }
    
    return baseVXM;
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('hospital')
        .setDescription('Get medical help and revival services')
        .addSubcommand(subcommand =>
            subcommand
                .setName('status')
                .setDescription('Check your medical status'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('revive')
                .setDescription('Get revived by NPC doctors'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('offer')
                .setDescription('Offer to revive another player')
                .addUserOption(option =>
                    option.setName('patient')
                        .setDescription('The player to revive')
                        .setRequired(true))
                .addIntegerOption(option =>
                    option.setName('price')
                        .setDescription('Your revival fee (100-400 VXM)')
                        .setRequired(true)
                        .setMinValue(100)
                        .setMaxValue(400)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('insurance')
                .setDescription('Purchase vitality insurance')),

    async execute(interaction) {
        // Check if vitality system is enabled
        if (!vitalityConfig.enabled) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '🔒 The vitality system is currently disabled.',
                flags: 64
            });
        }

        const subcommand = interaction.options.getSubcommand();
        
        try {
            switch (subcommand) {
                case 'status':
                    await handleStatus(interaction);
                    break;
                case 'revive':
                    await handleNPCRevive(interaction);
                    break;
                case 'offer':
                    await handlePlayerReviveOffer(interaction);
                    break;
                case 'insurance':
                    await handleInsurance(interaction);
                    break;
            }
        } catch (error) {
            console.error('Error in hospital command:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ An error occurred while processing your hospital request.',
                flags: 64
            });
        }
    },

    async handleButtonInteraction(interaction) {
        const customId = interaction.customId;
        
        try {
            if (customId === 'hospital_npc_revive_confirm') {
                await executeNPCRevive(interaction);
            } else if (customId === 'hospital_insurance_purchase') {
                await executeInsurancePurchase(interaction);
            } else if (customId.startsWith('hospital_player_revive_accept_')) {
                const [, , , , doctorId, price] = customId.split('_');
                await executePlayerRevive(interaction, doctorId, parseInt(price));
            }
        } catch (error) {
            console.error('Error in hospital button interaction:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ An error occurred while processing your request.',
                flags: 64
            });
        }
    }
};

async function handleStatus(interaction) {
    try {
        const user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ User not found. Please use `/start` to begin!',
                flags: 64
            });
        }

        const userId = user.id;
        const vitals = await VitalityService.get(userId);
        const vi = VitalityService.computeVI(vitals);
        const status = VitalityService.computeStatus(vi);

        const embed = new EmbedBuilder()
            .setColor(VitalityEffects.getStatusColor(status.label))
            .setTitle('🏥 Medical Status')
            .setDescription(`**Status:** ${VitalityEffects.getStatusEmoji(status.label)} ${status.label}`)
            .addFields(
                {
                    name: '💚 Vital Integrity',
                    value: `${vi}/100`,
                    inline: true
                },
                {
                    name: '🛡️ Insurance',
                    value: vitals.insured ? '✅ Active' : '❌ None',
                    inline: true
                }
            );

        if (vi === 0) {
            const npcCost = await calculateNPCRevivalCost(userId, vitals);
            
            embed.addFields({
                name: '☠️ Coma Status',
                value: `You are unconscious and need medical attention!`,
                inline: false
            });

            embed.addFields({
                name: '💊 NPC Revival Cost',
                value: `${npcCost.toLocaleString()} VXM${vitals.insured ? ' (insured - 80% discount)' : ''}`,
                inline: true
            });

            // Check cooldown
            const cooldownCheck = VitalityValidators.validateNPCRevivalCooldown(vitals);
            if (!cooldownCheck.valid) {
                embed.addFields({
                    name: '⏰ NPC Cooldown',
                    value: cooldownCheck.error,
                    inline: false
                });
            }

            // Check auto-reset
            const autoResetCheck = VitalityValidators.validateComaAutoReset(vitals);
            if (autoResetCheck.eligible) {
                embed.addFields({
                    name: '🔄 Auto-Recovery Available',
                    value: 'You can auto-recover now! Use `/hospital revive`',
                    inline: false
                });
            } else if (autoResetCheck.hoursRemaining) {
                embed.addFields({
                    name: '⏳ Auto-Recovery',
                    value: `In ${autoResetCheck.hoursRemaining} hour(s)`,
                    inline: false
                });
            }
        } else {
            embed.addFields({
                name: '✅ Health Status',
                value: 'You are conscious and active. No medical attention needed.',
                inline: false
            });
        }

        // Show insurance renewal info
        if (vitals.insured && vitals.insuranceRenewAt) {
            const renewDate = new Date(vitals.insuranceRenewAt);
            embed.addFields({
                name: '📅 Insurance Renewal',
                value: `${renewDate.toLocaleDateString()}`,
                inline: false
            });
        }

        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            flags: 64
        });
    } catch (error) {
        console.error('Error in hospital status:', error);
        throw error;
    }
}

async function handleNPCRevive(interaction) {
    try {
        const user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ User not found. Please use `/start` to begin!',
                flags: 64
            });
        }

        const userId = user.id;
        const vitals = await VitalityService.get(userId);
        const vi = VitalityService.computeVI(vitals);

        // Check if user is in coma
        const comaCheck = VitalityValidators.validateInComa(vitals);
        if (!comaCheck.valid) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: comaCheck.error,
                flags: 64
            });
        }

        // Check auto-reset eligibility
        const autoResetCheck = VitalityValidators.validateComaAutoReset(vitals);
        if (autoResetCheck.eligible) {
            // Auto-reset vitals for free
            const resetVitals = {
                ...vitals,
                hunger: vitalityConfig.coma.vitalResetValue,
                thirst: vitalityConfig.coma.vitalResetValue,
                sleep: vitalityConfig.coma.vitalResetValue,
                hygiene: vitalityConfig.coma.vitalResetValue,
                mental: vitalityConfig.coma.vitalResetValue,
                status: 'Weakened',
                comaAt: null
            };

            await VitalityService.save(userId, resetVitals);

            const embed = new EmbedBuilder()
                .setColor('#00ff00')
                .setTitle('🔄 Auto-Recovery Complete!')
                .setDescription('You have been unconscious for 24 hours and have automatically recovered.')
                .addFields({
                    name: '💚 Vitals Restored',
                    value: `All vitals reset to ${vitalityConfig.coma.vitalResetValue}/100`,
                    inline: false
                });

            return await SafeInteractionHandler.safeReply(interaction, {
                embeds: [embed],
                flags: 64
            });
        }

        // Calculate NPC revival cost
        const cost = await calculateNPCRevivalCost(userId, vitals);
        const wallet = await storage.getWallet(userId);
        const balance = parseFloat(wallet?.balance || 0);

        // Check cooldown
        const cooldownCheck = VitalityValidators.validateNPCRevivalCooldown(vitals);

        const embed = new EmbedBuilder()
            .setColor('#9945ff')
            .setTitle('🏥 NPC Hospital Revival')
            .setDescription('Get revived by our professional medical staff.')
            .addFields(
                {
                    name: '💰 Cost',
                    value: `${cost.toLocaleString()} VXM${vitals.insured ? ' (insured)' : ''}`,
                    inline: true
                },
                {
                    name: '💳 Your Balance',
                    value: `${balance.toLocaleString()} VXM`,
                    inline: true
                },
                {
                    name: '📊 Recovery',
                    value: `All vitals → ${vitalityConfig.coma.vitalResetValue}/100`,
                    inline: false
                },
                {
                    name: '⚠️ Penalty',
                    value: `-${vitalityConfig.hospital.npc.creditPenalty} credit score`,
                    inline: false
                }
            );

        if (!cooldownCheck.valid) {
            embed.addFields({
                name: '❌ Cooldown Active',
                value: cooldownCheck.error,
                inline: false
            });

            return await SafeInteractionHandler.safeReply(interaction, {
                embeds: [embed],
                flags: 64
            });
        }

        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('hospital_npc_revive_confirm')
                    .setLabel('✅ Revive Me')
                    .setStyle(ButtonStyle.Success)
                    .setDisabled(balance < cost)
            );

        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            components: [row],
            flags: 64
        });
    } catch (error) {
        console.error('Error in NPC revive:', error);
        throw error;
    }
}

async function executeNPCRevive(interaction) {
    try {
        const user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ User not found.',
                flags: 64
            });
        }

        const userId = user.id;
        const vitals = await VitalityService.get(userId);
        
        // Check if in coma
        const vi = VitalityService.computeVI(vitals);
        if (vi > 0) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ You are not in a coma!',
                flags: 64
            });
        }

        // Check cooldown
        const cooldownCheck = VitalityValidators.validateNPCRevivalCooldown(vitals);
        if (!cooldownCheck.valid) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ ${cooldownCheck.error}`,
                flags: 64
            });
        }

        // Calculate cost
        const cost = await calculateNPCRevivalCost(userId, vitals);
        const wallet = await storage.getWallet(userId);
        const balance = parseFloat(wallet?.balance || 0);

        if (balance < cost) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Insufficient funds! You need ${cost.toLocaleString()} VXM but only have ${balance.toLocaleString()} VXM.`,
                flags: 64
            });
        }

        // Execute revival
        const newBalance = balance - cost;
        await storage.updateWallet(userId, { balance: newBalance.toString() });

        // Reset vitals
        const resetVitals = {
            ...vitals,
            hunger: vitalityConfig.coma.vitalResetValue,
            thirst: vitalityConfig.coma.vitalResetValue,
            sleep: vitalityConfig.coma.vitalResetValue,
            hygiene: vitalityConfig.coma.vitalResetValue,
            mental: vitalityConfig.coma.vitalResetValue,
            status: 'Weakened',
            comaAt: null,
            lastNPCRevival: new Date()
        };

        await VitalityService.save(userId, resetVitals);

        // Apply credit penalty
        const creditPenalty = vitalityConfig.hospital.npc.creditPenalty;

        // Log transaction
        await storage.createTransaction({
            fromUserId: userId,
            toUserId: null,
            amount: cost.toString(),
            type: 'hospital_npc',
            status: 'completed',
            description: 'NPC Hospital Revival',
            timestamp: new Date()
        });

        const result = {
            success: true,
            cost,
            newBalance,
            creditPenalty
        };

        if (!result.success) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ ${result.errors.join('\n')}`,
                flags: 64
            });
        }

        const embed = new EmbedBuilder()
            .setColor('#00ff00')
            .setTitle('✅ Revival Successful!')
            .setDescription('You have been revived by NPC medical staff.')
            .addFields(
                {
                    name: '💰 Cost',
                    value: `${result.cost.toLocaleString()} VXM`,
                    inline: true
                },
                {
                    name: '💳 New Balance',
                    value: `${result.newBalance.toLocaleString()} VXM`,
                    inline: true
                },
                {
                    name: '💚 Vitals',
                    value: `All restored to ${vitalityConfig.coma.vitalResetValue}/100`,
                    inline: false
                },
                {
                    name: '📉 Credit Score',
                    value: `-${result.creditPenalty} points`,
                    inline: false
                }
            )
            .setTimestamp();

        await SafeInteractionHandler.safeUpdate(interaction, {
            embeds: [embed],
            components: []
        });
    } catch (error) {
        console.error('Error executing NPC revive:', error);
        throw error;
    }
}

async function handlePlayerReviveOffer(interaction) {
    try {
        const doctorUser = await storage.getUserByDiscordId(interaction.user.id);
        const patient = interaction.options.getUser('patient');
        const price = interaction.options.getInteger('price');

        if (!doctorUser) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ User not found. Please use `/start` to begin!',
                flags: 64
            });
        }

        const doctorId = doctorUser.id;

        if (patient.id === interaction.user.id) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ You cannot revive yourself!',
                flags: 64
            });
        }

        const patientUser = await storage.getUserByDiscordId(patient.id);
        if (!patientUser) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Patient not found in the system.',
                flags: 64
            });
        }

        const patientUserId = patientUser.id;

        // Check if patient is in coma
        const patientVitals = await VitalityService.get(patientUserId);
        const comaCheck = VitalityValidators.validateInComa(patientVitals);
        
        if (!comaCheck.valid) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ ${patient.username} is not in a coma!`,
                flags: 64
            });
        }

        // Validate price
        const priceValidation = VitalityValidators.validatePlayerRevivalPrice(price);
        if (!priceValidation.valid) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: priceValidation.error,
                flags: 64
            });
        }

        // Create offer embed
        const treasuryFee = Math.floor(price * vitalityConfig.hospital.playerRevive.treasurySkimPct);
        const doctorEarnings = price - treasuryFee;

        const embed = new EmbedBuilder()
            .setColor('#9945ff')
            .setTitle('💊 Player Revival Offer')
            .setDescription(`${interaction.user.username} offers to revive ${patient.username}!`)
            .addFields(
                {
                    name: '💰 Total Cost',
                    value: `${price.toLocaleString()} VXM`,
                    inline: true
                },
                {
                    name: '👨‍⚕️ Doctor Earnings',
                    value: `${doctorEarnings.toLocaleString()} VXM`,
                    inline: true
                },
                {
                    name: '🏦 Treasury Fee',
                    value: `${treasuryFee.toLocaleString()} VXM (2%)`,
                    inline: false
                },
                {
                    name: '📊 Recovery',
                    value: `All vitals → ${vitalityConfig.coma.vitalResetValue}/100`,
                    inline: false
                }
            );

        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`hospital_player_revive_accept_${doctorId}_${price}`)
                    .setLabel('✅ Accept Revival')
                    .setStyle(ButtonStyle.Success)
            );

        // Mention the patient
        await SafeInteractionHandler.safeReply(interaction, {
            content: `${patient}, you have a revival offer!`,
            embeds: [embed],
            components: [row]
        });
    } catch (error) {
        console.error('Error in player revive offer:', error);
        throw error;
    }
}

async function executePlayerRevive(interaction, doctorIdStr, price) {
    try {
        const patientUser = await storage.getUserByDiscordId(interaction.user.id);
        const doctorUserId = parseInt(doctorIdStr);

        if (!patientUser) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ User not found.',
                flags: 64
            });
        }

        const patientUserId = patientUser.id;
        const patientVitals = await VitalityService.get(patientUserId);
        
        // Check if in coma
        const vi = VitalityService.computeVI(patientVitals);
        if (vi > 0) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ You are not in a coma!',
                flags: 64
            });
        }

        // Check balance
        const patientWallet = await storage.getWallet(patientUserId);
        const patientBalance = parseFloat(patientWallet?.balance || 0);

        if (patientBalance < price) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Insufficient funds! You need ${price.toLocaleString()} VXM but only have ${patientBalance.toLocaleString()} VXM.`,
                flags: 64
            });
        }

        // Calculate split
        const treasuryFee = Math.floor(price * vitalityConfig.hospital.playerRevive.treasurySkimPct);
        const doctorAmount = price - treasuryFee;
        const doctorRepGain = vitalityConfig.hospital.playerRevive.doctorRepGain;

        // Deduct from patient
        const newPatientBalance = patientBalance - price;
        await storage.updateWallet(patientUserId, { balance: newPatientBalance.toString() });

        // Add to doctor
        const doctorWallet = await storage.getWallet(doctorUserId);
        const doctorBalance = parseFloat(doctorWallet?.balance || 0);
        const newDoctorBalance = doctorBalance + doctorAmount;
        await storage.updateWallet(doctorUserId, { balance: newDoctorBalance.toString() });

        // Reset patient vitals
        const resetVitals = {
            ...patientVitals,
            hunger: vitalityConfig.coma.vitalResetValue,
            thirst: vitalityConfig.coma.vitalResetValue,
            sleep: vitalityConfig.coma.vitalResetValue,
            hygiene: vitalityConfig.coma.vitalResetValue,
            mental: vitalityConfig.coma.vitalResetValue,
            status: 'Weakened',
            comaAt: null
        };

        await VitalityService.save(patientUserId, resetVitals);

        // Log transactions
        await storage.createTransaction({
            fromUserId: patientUserId,
            toUserId: doctorUserId,
            amount: price.toString(),
            type: 'hospital_player',
            status: 'completed',
            description: 'Player Revival Service',
            timestamp: new Date()
        });

        const result = {
            success: true,
            price,
            newPatientBalance,
            doctorAmount,
            doctorRepGain
        };

        if (!result.success) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ ${result.errors.join('\n')}`,
                flags: 64
            });
        }

        const doctorUser = await storage.getUser(doctorUserId);

        const embed = new EmbedBuilder()
            .setColor('#00ff00')
            .setTitle('✅ Player Revival Successful!')
            .setDescription(`You have been revived by ${doctorUser.username}!`)
            .addFields(
                {
                    name: '💰 Total Paid',
                    value: `${result.price.toLocaleString()} VXM`,
                    inline: true
                },
                {
                    name: '💳 New Balance',
                    value: `${result.newPatientBalance.toLocaleString()} VXM`,
                    inline: true
                },
                {
                    name: '👨‍⚕️ Doctor Earned',
                    value: `${result.doctorAmount.toLocaleString()} VXM (+${result.doctorRepGain} rep)`,
                    inline: false
                },
                {
                    name: '💚 Vitals',
                    value: `All restored to ${vitalityConfig.coma.vitalResetValue}/100`,
                    inline: false
                }
            )
            .setTimestamp();

        await SafeInteractionHandler.safeUpdate(interaction, {
            embeds: [embed],
            components: []
        });
    } catch (error) {
        console.error('Error executing player revive:', error);
        throw error;
    }
}

async function handleInsurance(interaction) {
    try {
        const user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ User not found. Please use `/start` to begin!',
                flags: 64
            });
        }

        if (!vitalityConfig.hospital.insurance.enabled) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Insurance is currently disabled.',
                flags: 64
            });
        }

        const userId = user.id;
        const vitals = await VitalityService.get(userId);
        const monthlyUSD = vitalityConfig.hospital.insurance.monthlyUSD;
        const costVXM = await convertUSDtoVXM(monthlyUSD);

        const embed = new EmbedBuilder()
            .setColor('#9945ff')
            .setTitle('🛡️ Vitality Insurance')
            .setDescription('Protect yourself with comprehensive health insurance!')
            .addFields(
                {
                    name: '💰 Monthly Premium',
                    value: `${costVXM.toLocaleString()} VXM ($${monthlyUSD.toFixed(2)} USD)`,
                    inline: true
                },
                {
                    name: '🏥 Coverage',
                    value: `${Math.round((1 - vitalityConfig.hospital.insurance.reviveCopayPct) * 100)}% off all revivals`,
                    inline: true
                },
                {
                    name: '📅 Duration',
                    value: '30 Days',
                    inline: true
                }
            );

        if (vitals.insured) {
            const renewDate = vitals.insuranceRenewAt ? new Date(vitals.insuranceRenewAt).toLocaleDateString() : 'Unknown';
            embed.addFields({
                name: '✅ Current Status',
                value: `Active • Renews: ${renewDate}`,
                inline: false
            });
        } else {
            embed.addFields({
                name: '❌ Current Status',
                value: 'Not Insured',
                inline: false
            });
        }

        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('hospital_insurance_purchase')
                    .setLabel(vitals.insured ? '🔄 Renew Insurance' : '✅ Purchase Insurance')
                    .setStyle(ButtonStyle.Primary)
            );

        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            components: [row],
            flags: 64
        });
    } catch (error) {
        console.error('Error in insurance:', error);
        throw error;
    }
}

async function executeInsurancePurchase(interaction) {
    try {
        const user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ User not found.',
                flags: 64
            });
        }

        const userId = user.id;
        const vitals = await VitalityService.get(userId);
        
        // Calculate cost
        const monthlyUSD = vitalityConfig.hospital.insurance.monthlyUSD;
        const cost = await convertUSDtoVXM(monthlyUSD);
        
        // Check balance
        const wallet = await storage.getWallet(userId);
        const balance = parseFloat(wallet?.balance || 0);
        
        if (balance < cost) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Insufficient funds! You need ${cost.toLocaleString()} VXM but only have ${balance.toLocaleString()} VXM.`,
                flags: 64
            });
        }

        // Execute purchase
        const newBalance = balance - cost;
        await storage.updateWallet(userId, { balance: newBalance.toString() });

        // Set insurance
        const renewAt = new Date();
        renewAt.setDate(renewAt.getDate() + 30);

        const updatedVitals = {
            ...vitals,
            insured: true,
            insuranceRenewAt: renewAt
        };

        await VitalityService.save(userId, updatedVitals);

        // Log transaction
        await storage.createTransaction({
            fromUserId: userId,
            toUserId: null,
            amount: cost.toString(),
            type: 'insurance',
            status: 'completed',
            description: 'Vitality Insurance - 30 Days',
            timestamp: new Date()
        });

        const result = {
            success: true,
            cost,
            newBalance,
            renewAt
        };

        if (!result.success) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ ${result.errors.join('\n')}`,
                flags: 64
            });
        }

        const renewDate = new Date(result.renewAt).toLocaleDateString();

        const embed = new EmbedBuilder()
            .setColor('#00ff00')
            .setTitle('✅ Insurance Activated!')
            .setDescription('Your vitality insurance is now active.')
            .addFields(
                {
                    name: '💰 Premium Paid',
                    value: `${result.cost.toLocaleString()} VXM`,
                    inline: true
                },
                {
                    name: '💳 New Balance',
                    value: `${result.newBalance.toLocaleString()} VXM`,
                    inline: true
                },
                {
                    name: '📅 Renewal Date',
                    value: renewDate,
                    inline: false
                }
            )
            .setTimestamp();

        await SafeInteractionHandler.safeUpdate(interaction, {
            embeds: [embed],
            components: []
        });
    } catch (error) {
        console.error('Error executing insurance purchase:', error);
        throw error;
    }
}
