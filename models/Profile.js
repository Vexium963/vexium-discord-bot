const { storage } = require('../server/storage');
const { validateUserProfile } = require('../utils/validation');

class Profile {
    constructor(data) {
        this.id = data.id;
        this.userId = data.userId;
        this.firstName = data.firstName;
        this.lastName = data.lastName;
        this.age = data.age;
        this.gender = data.gender;
        this.race = data.race;
        this.location = data.location;
        this.biography = data.biography;
        this.profilePicture = data.profilePicture;
        this.createdAt = data.createdAt;
        this.updatedAt = data.updatedAt;
    }

    static async findByUserId(userId) {
        try {
            const profileData = await storage.getProfile(userId);
            return profileData ? new Profile(profileData) : null;
        } catch (error) {
            console.error('Error finding profile by user ID:', error);
            return null;
        }
    }

    static async create(profileData) {
        try {
            // Validate profile data
            const validation = validateUserProfile(profileData);
            if (!validation.isValid) {
                throw new Error(`Invalid profile data: ${validation.errors.join(', ')}`);
            }

            const createdProfile = await storage.createProfile(profileData);
            return new Profile(createdProfile);
        } catch (error) {
            console.error('Error creating profile:', error);
            throw error;
        }
    }

    async update(updates) {
        try {
            // Validate updates
            const validation = validateUserProfile({ ...this.toJSON(), ...updates });
            if (!validation.isValid) {
                throw new Error(`Invalid profile updates: ${validation.errors.join(', ')}`);
            }

            const updatedProfile = await storage.updateProfile(this.userId, updates);
            if (updatedProfile) {
                // Update current instance
                Object.assign(this, updatedProfile);
                return this;
            }
            return null;
        } catch (error) {
            console.error('Error updating profile:', error);
            throw error;
        }
    }

    async getUser() {
        try {
            return await storage.getUser(this.userId);
        } catch (error) {
            console.error('Error getting profile user:', error);
            return null;
        }
    }

    getFullName() {
        const firstName = this.firstName || '';
        const lastName = this.lastName || '';
        return `${firstName} ${lastName}`.trim() || 'Unknown';
    }

    getDisplayAge() {
        return this.age ? `${this.age} years old` : 'Age not specified';
    }

    getDisplayGender() {
        return this.gender || 'Not specified';
    }

    getDisplayRace() {
        return this.race || 'Not specified';
    }

    getDisplayLocation() {
        return this.location || 'Location not specified';
    }

    getBiography() {
        return this.biography || 'No biography provided';
    }

    getProfilePicture() {
        return this.profilePicture || null;
    }

    isComplete() {
        return !!(
            this.firstName &&
            this.lastName &&
            this.age &&
            this.gender &&
            this.race
        );
    }

    getCompletionPercentage() {
        const fields = [
            'firstName',
            'lastName',
            'age',
            'gender',
            'race',
            'location',
            'biography',
            'profilePicture'
        ];

        const completedFields = fields.filter(field => this[field] && this[field].toString().trim() !== '');
        return Math.round((completedFields.length / fields.length) * 100);
    }

    getMissingFields() {
        const requiredFields = [
            { field: 'firstName', label: 'First Name' },
            { field: 'lastName', label: 'Last Name' },
            { field: 'age', label: 'Age' },
            { field: 'gender', label: 'Gender' },
            { field: 'race', label: 'Race/Ethnicity' }
        ];

        return requiredFields.filter(({ field }) => !this[field] || this[field].toString().trim() === '');
    }

    getOptionalFields() {
        const optionalFields = [
            { field: 'location', label: 'Location' },
            { field: 'biography', label: 'Biography' },
            { field: 'profilePicture', label: 'Profile Picture' }
        ];

        return optionalFields.filter(({ field }) => !this[field] || this[field].toString().trim() === '');
    }

    async updateProfilePicture(imageUrl) {
        try {
            return await this.update({ profilePicture: imageUrl });
        } catch (error) {
            console.error('Error updating profile picture:', error);
            throw error;
        }
    }

    async updateBiography(biography) {
        try {
            return await this.update({ biography });
        } catch (error) {
            console.error('Error updating biography:', error);
            throw error;
        }
    }

    async updateLocation(location) {
        try {
            return await this.update({ location });
        } catch (error) {
            console.error('Error updating location:', error);
            throw error;
        }
    }

    getAgeCategory() {
        if (!this.age) return 'Unknown';
        
        if (this.age < 18) return 'Minor';
        if (this.age < 25) return 'Young Adult';
        if (this.age < 35) return 'Adult';
        if (this.age < 50) return 'Middle-aged';
        if (this.age < 65) return 'Senior';
        return 'Elder';
    }

    isMinor() {
        return this.age && this.age < 18;
    }

    isAdult() {
        return this.age && this.age >= 18;
    }

    getProfileSummary() {
        return {
            fullName: this.getFullName(),
            age: this.getDisplayAge(),
            gender: this.getDisplayGender(),
            race: this.getDisplayRace(),
            location: this.getDisplayLocation(),
            biography: this.getBiography(),
            isComplete: this.isComplete(),
            completionPercentage: this.getCompletionPercentage(),
            ageCategory: this.getAgeCategory(),
            createdAt: this.createdAt,
            updatedAt: this.updatedAt
        };
    }

    generateProfileEmbed() {
        const embed = {
            title: `${this.getFullName()}'s Profile`,
            fields: [
                { name: 'Age', value: this.getDisplayAge(), inline: true },
                { name: 'Gender', value: this.getDisplayGender(), inline: true },
                { name: 'Race/Ethnicity', value: this.getDisplayRace(), inline: true }
            ],
            color: 0x0099ff,
            timestamp: new Date().toISOString()
        };

        if (this.location) {
            embed.fields.push({ name: 'Location', value: this.location, inline: true });
        }

        if (this.biography) {
            embed.fields.push({ name: 'Biography', value: this.biography, inline: false });
        }

        if (this.profilePicture) {
            embed.thumbnail = { url: this.profilePicture };
        }

        embed.footer = {
            text: `Profile completion: ${this.getCompletionPercentage()}%`
        };

        return embed;
    }

    toJSON() {
        return {
            id: this.id,
            userId: this.userId,
            firstName: this.firstName,
            lastName: this.lastName,
            age: this.age,
            gender: this.gender,
            race: this.race,
            location: this.location,
            biography: this.biography,
            profilePicture: this.profilePicture,
            createdAt: this.createdAt,
            updatedAt: this.updatedAt
        };
    }

    toString() {
        return `Profile(${this.id}, ${this.getFullName()}, completion: ${this.getCompletionPercentage()}%)`;
    }
}

module.exports = Profile;
