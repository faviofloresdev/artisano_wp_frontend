import {defineCloudflareConfig} from '@opennextjs/cloudflare';

// Public catalog and CMS requests use no-store; no shared incremental cache is required.
export default defineCloudflareConfig({});
