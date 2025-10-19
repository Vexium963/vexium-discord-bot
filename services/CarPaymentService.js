const { storage } = require('../server/storage');

class CarPaymentService {
    constructor() {
        this.checkInterval = 3600000;
    }

    /**
     * Start the car payment monitoring service
     * @param {Client} client - Discord client
     */
    start(client) {
        console.log('🚗 Car Payment Service starting...');
        this.client = client;
        
        setInterval(async () => {
            await this.checkPaymentsDue();
        }, this.checkInterval);

        console.log('✅ Car Payment Service started - Checking payments every hour');
    }

    /**
     * Check for cars with payments due and send reminders
     */
    async checkPaymentsDue() {
        try {
            const carsWithPayments = await storage.getCarsWithPaymentsDue();
            
            for (const car of carsWithPayments) {
                await this.processPaymentReminder(car);
            }
        } catch (error) {
            console.error('Error checking car payments:', error);
        }
    }

    /**
     * Process a payment reminder for a car
     * @param {Object} car - Car object with payment data
     */
    async processPaymentReminder(car) {
        try {
            const user = await storage.getUser(car.userId);
            if (!user) return;

            const discordUser = await this.client.users.fetch(user.discordId).catch(() => null);
            if (!discordUser) return;

            const daysUntilDue = Math.ceil((new Date(car.nextPaymentDue) - new Date()) / (1000 * 60 * 60 * 24));

            if (daysUntilDue <= 3 && daysUntilDue > 0) {
                await discordUser.send({
                    content: `⚠️ **Car Payment Reminder**\n\n` +
                        `Your ${car.carData?.brand} ${car.carData?.name} payment is due in ${daysUntilDue} day${daysUntilDue > 1 ? 's' : ''}!\n\n` +
                        `💳 Payment Amount: ${parseFloat(car.paymentAmount).toLocaleString()} VXM\n` +
                        `📅 Due Date: <t:${Math.floor(new Date(car.nextPaymentDue).getTime() / 1000)}:F>\n` +
                        `📊 Payments Remaining: ${car.paymentsRemaining}\n\n` +
                        `Use \`/carpay\` to make your payment!`
                }).catch(() => {});
            } else if (daysUntilDue <= 0) {
                await this.processMissedPayment(car, user);
            }
        } catch (error) {
            console.error('Error processing payment reminder:', error);
        }
    }

    /**
     * Process a missed payment (repossession warning)
     * @param {Object} car - Car object
     * @param {Object} user - User object
     */
    async processMissedPayment(car, user) {
        try {
            const discordUser = await this.client.users.fetch(user.discordId).catch(() => null);
            if (!discordUser) return;

            const daysPastDue = Math.abs(Math.ceil((new Date(car.nextPaymentDue) - new Date()) / (1000 * 60 * 60 * 24)));

            if (daysPastDue >= 7) {
                await storage.repossessCar(car.id);
                
                await discordUser.send({
                    content: `🚨 **CAR REPOSSESSED**\n\n` +
                        `Your ${car.carData?.brand} ${car.carData?.name} has been repossessed due to non-payment.\n\n` +
                        `❌ ${daysPastDue} days past due\n` +
                        `💔 Vehicle removed from your garage\n\n` +
                        `Please make payments on time to avoid this in the future!`
                }).catch(() => {});
            } else {
                await discordUser.send({
                    content: `⚠️ **PAYMENT OVERDUE - URGENT**\n\n` +
                        `Your ${car.carData?.brand} ${car.carData?.name} payment is ${daysPastDue} day${daysPastDue > 1 ? 's' : ''} overdue!\n\n` +
                        `💳 Payment Amount: ${parseFloat(car.paymentAmount).toLocaleString()} VXM\n` +
                        `🚨 **WARNING:** Your car will be repossessed in ${7 - daysPastDue} days!\n\n` +
                        `Use \`/carpay\` immediately to avoid repossession!`
                }).catch(() => {});
            }
        } catch (error) {
            console.error('Error processing missed payment:', error);
        }
    }

    /**
     * Make a car payment
     * @param {number} userId - User ID
     * @param {number} carId - Car ID
     * @returns {Promise<Object>} Payment result
     */
    async makePayment(userId, carId) {
        try {
            const car = await storage.getUserCar(userId, carId);
            if (!car) {
                throw new Error('Car not found');
            }

            if (car.isPaidOff) {
                throw new Error('This car is already paid off!');
            }

            const user = await storage.getUser(userId);
            const wallet = await storage.getWallet(userId);
            const balance = wallet ? parseFloat(wallet.vexiumBalance || 0) : 0;
            
            if (balance < parseFloat(car.paymentAmount)) {
                throw new Error(`Insufficient funds! You need ${parseFloat(car.paymentAmount).toLocaleString()} VXM`);
            }

            const paymentAmount = parseFloat(car.paymentAmount);
            const remainingBalance = parseFloat(car.loanAmount) - parseFloat(car.totalPaid);
            const totalInterest = parseFloat(car.loanAmount) * parseFloat(car.interestRate);
            const interestPerPayment = totalInterest / car.paymentsRemaining;
            const principalAmount = paymentAmount - interestPerPayment;

            await storage.deductBalance(user.discordId, paymentAmount);

            await storage.recordCarPayment({
                userCarId: car.id,
                paymentAmount,
                principalAmount,
                interestAmount,
                remainingBalance: Math.max(0, remainingBalance - principalAmount)
            });

            const newPaymentsRemaining = car.paymentsRemaining - 1;
            const isPaidOff = newPaymentsRemaining <= 0;
            
            const nextPaymentDue = new Date(car.nextPaymentDue);
            if (car.paymentFrequency === 'biweekly') {
                nextPaymentDue.setDate(nextPaymentDue.getDate() + 14);
            } else {
                nextPaymentDue.setMonth(nextPaymentDue.getMonth() + 1);
            }

            await storage.updateUserCar(car.id, {
                paymentsRemaining: newPaymentsRemaining,
                totalPaid: parseFloat(car.totalPaid) + paymentAmount,
                nextPaymentDue: isPaidOff ? null : nextPaymentDue,
                isPaidOff,
                paidOffAt: isPaidOff ? new Date() : null
            });

            return {
                success: true,
                isPaidOff,
                remainingPayments: newPaymentsRemaining,
                nextPaymentDue: isPaidOff ? null : nextPaymentDue
            };
        } catch (error) {
            console.error('Error making car payment:', error);
            throw error;
        }
    }
}

module.exports = new CarPaymentService();
