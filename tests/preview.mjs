import { preview } from 'astro';

export default async function setup() {
    const server = await preview({
        base: '/app/',
        server: { host: '127.0.0.1', port: 0 },
        logLevel: 'error',
    });
    process.env.TOOLBOX_TEST_URL = `http://127.0.0.1:${server.port}/app/`;
    return () => server.stop();
}
