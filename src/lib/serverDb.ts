import fs from 'fs';
import path from 'path';

const DB_FILE = path.join(process.cwd(), '.vikdash_db.json');

interface DbSchema {
    users: Record<string, { email: string; vikdashId: string; name?: string }>;
    notifications: any[];
    workspaces: any[];
    adsCache: Record<string, any>;
}

const DEFAULT_DB: DbSchema = {
    users: {},
    notifications: [],
    workspaces: [],
    adsCache: {},
};

export function getDb(): DbSchema {
    if (!fs.existsSync(DB_FILE)) {
        fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_DB, null, 2), 'utf8');
        return DEFAULT_DB;
    }
    try {
        const raw = fs.readFileSync(DB_FILE, 'utf8');
        return JSON.parse(raw);
    } catch {
        return DEFAULT_DB;
    }
}

export function saveDb(data: DbSchema) {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}
