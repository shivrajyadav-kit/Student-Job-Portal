import mongoose from 'mongoose';

mongoose.connect(process.env.MONGO_URI);

const userSchema = new mongoose.Schema(
    {
       username: {
        type: String,
        trim: true
       },
       email: {
        type: String,
        trim: true,
        lowercase: true
       } ,
       password: {
        type: String,
        trim: true
       },
       phone: {
        type: String,
        trim: true
       },
       role: {
        type: String,
        enum: ["STUDENT", "PROVIDER", "ADMIN"],
        default: "STUDENT"
       },
       resetPasswordToken: {
            type: String,
            default: null
        },
        resetPasswordExpires: {
            type: Date,
            default: null
        },
        newPassword: {
            type: String,
            default: null
        },
        confirmPassword: {
            type: String,
            default: null,
        },

    },
    {
        timestamps: true
    }
);

const userModel = mongoose.model("userModel", userSchema);

export default userModel;