import { Schema, model, models, Document as MongooseDocument } from 'mongoose';

interface IUser extends MongooseDocument {
    fullName: string;
    email: string;
    mobileNumber: string;
    gender: 'Male' | 'Female' | 'Other';
    dob: Date;
    age?: number;
    password: string;
    profilePhoto?: string;
    skills: string[];
    experience: {
        company: string;
        role: string;
        duration: string;
        description: string;
    }[];
    certifications: string[];
    createdAt: Date;
}

const UserSchema = new Schema({
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    mobileNumber: { type: String, required: true },
    gender: { type: String, enum: ['Male', 'Female', 'Other'], required: true },
    dob: { type: Date, required: true },
    age: { type: Number },
    password: { type: String, required: true },
    profilePhoto: { type: String },
    skills: [String],
    experience: [{
        company: String,
        role: String,
        duration: String,
        description: String
    }],
    certifications: [String],
    createdAt: { type: Date, default: Date.now },
});

// Middleware to calculate age before saving
UserSchema.pre('save', async function (this: IUser) {
    if (this.isModified('dob') && this.dob) {
        const diff = Date.now() - new Date(this.dob).getTime();
        const ageDate = new Date(diff);
        this.age = Math.abs(ageDate.getUTCFullYear() - 1970);
    }
});

const User = models.User || model('User', UserSchema);

export default User;
