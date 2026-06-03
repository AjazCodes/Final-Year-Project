import mongoose, { Schema, model, models, Document as MongooseDocument } from 'mongoose';

interface IDocument extends MongooseDocument {
    userId: mongoose.Types.ObjectId;
    type: 'resume' | 'cover-letter';
    name: string;
    content: Record<string, unknown>;
    templateId: string;
    pdfUrl?: string;
    createdAt: Date;
    updatedAt: Date;
}

const DocumentSchema = new Schema({
    userId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    type: {
        type: String,
        enum: ['resume', 'cover-letter'],
        default: 'resume'
    },
    name: {
        type: String,
        required: true,
        default: 'Untitled Document'
    },
    content: {
        type: Schema.Types.Mixed,
        required: true
    },
    templateId: {
        type: String,
        default: 'modern'
    },
    pdfUrl: {
        type: String,
        default: ''
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// Update the updatedAt field before saving
DocumentSchema.pre('save', async function (this: IDocument) {
    this.updatedAt = new Date();
});

const Document = models.Document || model('Document', DocumentSchema);

export default Document;
