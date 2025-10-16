/**
 * Vitality System - Main Export
 * Central export point for all vitality services
 */

const VitalityService = require('./VitalityService');
const VitalityEffects = require('./VitalityEffects');
const VitalityValidators = require('./VitalityValidators');
const VitalityEconomy = require('./VitalityEconomy');
const VitalityScheduler = require('./VitalityScheduler');

module.exports = {
  VitalityService,
  VitalityEffects,
  VitalityValidators,
  VitalityEconomy,
  VitalityScheduler
};
