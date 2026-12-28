import { isRuntimeErrorCode, RuntimeError } from './errors.js';
/** Talks to the runtime agent, the only service that is allowed to control Docker. */
export class AgentProvisioningProvider {
    baseUrl;
    token;
    constructor(baseUrl, token) {
        this.baseUrl = baseUrl;
        this.token = token;
    }
    createDatabase(input) {
        return this.request('POST', '/v1/databases', input);
    }
    async deleteDatabase(databaseId) {
        await this.request('DELETE', this.databasePath(databaseId));
    }
    async rotatePassword(databaseId, password) {
        await this.request('PUT', this.databasePath(databaseId, 'password'), { password });
    }
    async setAccess(databaseId, enabled) {
        await this.request('PUT', this.databasePath(databaseId, 'access'), { enabled });
    }
    async resizeDatabase(databaseId, memoryMb) {
        await this.request('PUT', this.databasePath(databaseId, 'size'), { memoryMb });
    }
    executeCommand({ databaseId, command, args }) {
        return this.request('POST', this.databasePath(databaseId, 'commands'), { command, args });
    }
    checkHealth(databaseId) {
        return this.request('GET', this.databasePath(databaseId, 'health'));
    }
    async getStatus(databaseId) {
        const { status } = await this.request('GET', this.databasePath(databaseId, 'status'));
        return status;
    }
    getStats(databaseId) {
        return this.request('GET', this.databasePath(databaseId, 'stats'));
    }
    databasePath(databaseId, action) {
        const path = `/v1/databases/${encodeURIComponent(databaseId)}`;
        return action ? `${path}/${action}` : path;
    }
    async request(method, path, body) {
        let response;
        try {
            response = await fetch(new URL(path, this.baseUrl), {
                method,
                headers: {
                    'x-runtime-agent-token': this.token,
                    ...(body === undefined ? {} : { 'content-type': 'application/json' }),
                },
                ...(body === undefined ? {} : { body: JSON.stringify(body) }),
                signal: AbortSignal.timeout(150_000),
            });
        }
        catch (error) {
            throw new RuntimeError('RUNTIME_UNAVAILABLE', 'The runtime agent could not be reached.', {
                cause: error,
            });
        }
        if (!response.ok) {
            const payload = (await response.json().catch(() => ({})));
            throw new RuntimeError(isRuntimeErrorCode(payload.code) ? payload.code : 'RUNTIME_UNAVAILABLE', payload.message ?? `The runtime agent answered with status ${response.status}.`);
        }
        return (response.status === 204 ? undefined : await response.json());
    }
}
//# sourceMappingURL=agent-provider.js.map