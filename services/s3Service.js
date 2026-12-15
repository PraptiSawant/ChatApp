const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');

const s3Client = new S3Client({
    region: process.env.AWS_REGION,
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
});

exports.uploadToS3 = async (fileBuffer, fileName, mimeType) => {
    const uniqueKey = `chat-media/${Date.now()}-${fileName.replace(/\s+/g, '_')}`;

    const command = new PutObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: uniqueKey,
        Body: fileBuffer,
        ContentType: mimeType,
    });

    await s3Client.send(command);
    const bucket = process.env.AWS_BUCKET_NAME;
    const region = process.env.AWS_REGION;

    return 'https://' + bucket + '.s3.' + region + '.amazonaws.com/' + uniqueKey;
};
