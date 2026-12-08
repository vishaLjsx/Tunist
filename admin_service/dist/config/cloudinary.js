import { v2 as cloudinary } from "cloudinary";
export const configureCloudinary = () => {
    cloudinary.config({
        cloud_name: process.env.CLOUD_NAME,
        api_key: process.env.CLOUD_API_KEY,
        api_secret: process.env.CLOUD_API_SECRET,
    });
};
/** Streams an in-memory file to Cloudinary (audio files are stored as resource_type "video"). */
export const uploadBuffer = (buffer, folder, resourceType) => new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder, resource_type: resourceType }, (error, result) => {
        if (error || !result)
            reject(error ?? new Error("Upload failed"));
        else
            resolve(result);
    });
    stream.end(buffer);
});
/**
 * Turns a delivery URL like
 * https://res.cloudinary.com/<cloud>/video/upload/v123/songs/abc.mp3
 * back into its public id ("songs/abc").
 */
const publicIdFromUrl = (url) => {
    const match = url.match(/\/upload\/(?:[^/]+\/)*?v\d+\/(.+)\.[a-z0-9]+$/i);
    return match ? match[1] : null;
};
/** Best-effort removal of uploaded assets so deleted songs/albums don't leave orphans behind. */
export const destroyAssets = async (assets) => {
    await Promise.allSettled(assets.map(({ url, type }) => {
        const publicId = url ? publicIdFromUrl(url) : null;
        return publicId
            ? cloudinary.uploader.destroy(publicId, { resource_type: type })
            : Promise.resolve();
    }));
};
