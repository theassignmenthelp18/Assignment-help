// Imported first by server/index.js: the standalone server always runs in production mode
// (strict settings checks), unless NODE_ENV says otherwise.
process.env.NODE_ENV ||= 'production';
