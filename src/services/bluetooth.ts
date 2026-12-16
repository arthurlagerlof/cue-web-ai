type GattCharacteristic = { value?: DataView | null; properties?: { write?: boolean; writeWithoutResponse?: boolean; notify?: boolean; indicate?: boolean }; startNotifications(): Promise<GattCharacteristic>; writeValueWithoutResponse?: (value: BufferSource) => Promise<void>; writeValue(value: BufferSource): Promise<void>; addEventListener(type: string, listener: (event: Event) => void): void; removeEventListener(type: string, listener: (event: Event) => void): void };
type GattService = { getCharacteristic(uuid: string): Promise<GattCharacteristic> };
type GattServer = { getPrimaryService(uuid: string): Promise<GattService> };
type BangleDevice = { name?: string | null; gatt?: { connected: boolean; connect(): Promise<GattServer>; disconnect(): void }; addEventListener(type: string, listener: () => void): void; removeEventListener(type: string, listener: () => void): void };
type BluetoothAPI = { requestDevice(options: { filters: { namePrefix: string }[]; optionalServices: string[] }): Promise<BangleDevice> };

const UART_SERVICE = '6e400001-b5a3-f393-e0a9-e50e24dcca9e';
const UART_RX = '6e400002-b5a3-f393-e0a9-e50e24dcca9e';
const UART_TX = '6e400003-b5a3-f393-e0a9-e50e24dcca9e';

const HEADER_SIZE = 9;
const MAX_DISPLAY_BYTES = 2450;
const GATT_CONNECTION_TIMEOUT_MS = 20000;
let nextMessageId = 1;

function watchDisplayDocument(document: object) {
  const value = document as Record<string, unknown>;
  const isRecord = (item: unknown): item is Record<string, unknown> => !!item && typeof item === 'object' && !Array.isArray(item);
  if (value.schema !== 'cue.display' || value.version !== 1
    || !Array.isArray(value.pages) || !value.pages.every(isRecord)
    || !Array.isArray(value.actions) || !value.actions.every(isRecord)
    || !Array.isArray(value.assets) || !value.assets.every(isRecord)) return document;
  return {
    schema: 'cue.watch.display',
    version: value.version,
    title: value.title,
    state: value.state,
    message: value.message,
    pages: value.pages.map(page => ({ title: page.title, elements: page.elements })),
    actions: value.actions.map(action => ({ id: action.id, label: action.label })),
    assets: value.assets.map(asset => ({ id: asset.id, alt: asset.alt })),
  };
}

export class BangleConnection {
  private device?: BangleDevice;
  private characteristic?: GattCharacteristic;
  private notificationCharacteristic?: GattCharacteristic;
  private notificationListener?: (event: Event) => void;
  private disconnectListener?: () => void;
  private connectionAttempt?: Promise<string>;
  private ready = false;
  private microphoneActive = false;
  private installing = false;
  private writeQueue: Promise<void> = Promise.resolve();
  private currentStatus = 'Not connected';
  private statusListeners = new Set<(message: string) => void>();
  onCommand?: (command: string) => void;
  onTrigger?: () => void;
  onAction?: (actionId: string) => void;
  onStatus?: (message: string) => void;
  onDiagnostic?: (message: string) => void;
  private incoming = new Uint8Array();
  private messages = new Map<number, { count: number; chunks: Map<number, Uint8Array>; timer: number }>();
  private seen = new Set<number>();
  private pendingAcks = new Map<number, (received: boolean | Error) => void>();
  private pendingCapabilities = new Map<number, () => void>();
  private projectionSupported?: boolean;
  private projectionProbe?: Promise<boolean>;
  private rawTestResolver?: (received: boolean) => void;
  private rawTestBuffer = '';
  get connected() { return this.ready && !!this.device?.gatt?.connected; }
  get status() { return this.currentStatus; }
  get bluetoothAvailable() { return typeof navigator !== 'undefined' && 'bluetooth' in navigator && !!(navigator as Navigator & { bluetooth?: BluetoothAPI }).bluetooth; }

  private setStatus(message: string) {
    this.currentStatus = message;
    this.onStatus?.(message);
    this.statusListeners.forEach(listener => listener(message));
  }

  subscribeStatus(listener: (message: string) => void) {
    this.statusListeners.add(listener);
    listener(this.currentStatus);
    return () => { this.statusListeners.delete(listener); };
  }

  async connect() {
    if (this.connected) return this.device?.name ?? 'Bangle.js';
    if (this.connectionAttempt) return this.connectionAttempt;
    const attempt = this.connectOnce();
    this.connectionAttempt = attempt;
    try {
      return await attempt;
    } finally {
      if (this.connectionAttempt === attempt) this.connectionAttempt = undefined;
    }
  }

  private async connectOnce() {
    this.setStatus('Requesting Bluetooth access…');
    try {
      if (!this.bluetoothAvailable) throw new Error('Web Bluetooth is unavailable. Use a supported Chromium browser over HTTPS or localhost.');
      const bluetooth = (navigator as Navigator & { bluetooth?: BluetoothAPI }).bluetooth;
      if (!bluetooth) throw new Error('Web Bluetooth is unavailable in this browser.');
      this.device = await bluetooth.requestDevice({ filters: [{ namePrefix: 'Bangle.js' }], optionalServices: [UART_SERVICE] });
      this.disconnectListener = () => {
        this.clearConnection();
        this.setStatus('Watch disconnected');
      };
      this.device.addEventListener('gattserverdisconnected', this.disconnectListener);
      this.setStatus('Connecting…');
      const device = this.device;
      const connectAttempt = device.gatt?.connect();
      if (!connectAttempt) throw new Error('Could not establish a GATT connection.');
      let timedOut = false;
      let timeout: number | undefined;
      const timeoutAttempt = new Promise<GattServer>((_resolve, reject) => {
        timeout = window.setTimeout(() => {
          timedOut = true;
          reject(new Error('Timed out while connecting to the watch.'));
        }, GATT_CONNECTION_TIMEOUT_MS);
      });
      void connectAttempt.then(
        () => { if (timedOut) device.gatt?.disconnect(); },
        error => { if (timedOut) this.onDiagnostic?.(`Late GATT connection failed: ${error instanceof Error ? error.message : String(error)}`); },
      );
      let server: GattServer;
      try {
        server = await Promise.race([connectAttempt, timeoutAttempt]);
      } finally {
        if (timeout !== undefined) window.clearTimeout(timeout);
      }
      const service = await server.getPrimaryService(UART_SERVICE);
      const tx = await service.getCharacteristic(UART_TX);
      this.characteristic = await service.getCharacteristic(UART_RX);
      this.onDiagnostic?.(`GATT ready: service ${UART_SERVICE}; write ${UART_RX} ${JSON.stringify(this.characteristic.properties)}; notify ${UART_TX} ${JSON.stringify(tx.properties)}`);
      this.notificationCharacteristic = tx;
      this.notificationListener = event => {
        const value = (event.target as unknown as GattCharacteristic).value;
        if (!value) return;
        const data = new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
        this.onDiagnostic?.(`TX notification (${data.length} bytes): ${Array.from(data, byte => byte.toString(16).padStart(2, '0')).join(' ')}`);
        if (this.rawTestResolver) {
          this.rawTestBuffer = (this.rawTestBuffer + new TextDecoder().decode(data)).slice(-256);
          if (this.rawTestBuffer.includes('ACK:TEST')) {
            this.onDiagnostic?.('Raw diagnostic ACK received: ACK:TEST');
            this.rawTestResolver(true);
          }
        }
        this.parseFrames(data);
      };
      tx.addEventListener('characteristicvaluechanged', this.notificationListener);
      await tx.startNotifications();
      this.ready = true;
      const name = this.device.name ?? 'Bangle.js';
      await this.sendMicrophoneStatus();
      this.setStatus(`Connected: ${name}`);
      this.onDiagnostic?.('Notifications enabled on UART TX');
      return name;
    } catch (error) {
      this.clearConnection();
      const message = error instanceof Error ? error.message : String(error);
      this.setStatus(`Connection failed: ${message}`);
      throw error;
    }
  }

  private clearConnection() {
    if (this.device && this.disconnectListener) this.device.removeEventListener('gattserverdisconnected', this.disconnectListener);
    if (this.notificationCharacteristic && this.notificationListener) this.notificationCharacteristic.removeEventListener('characteristicvaluechanged', this.notificationListener);
    this.pendingAcks.forEach(resolve => resolve(new Error('Watch disconnected before acknowledging the result.')));
    this.pendingAcks.clear();
    this.ready = false;
    this.device = undefined;
    this.characteristic = undefined;
    this.disconnectListener = undefined;
    this.notificationCharacteristic = undefined;
    this.notificationListener = undefined;
    this.projectionSupported = undefined;
    this.projectionProbe = undefined;
  }

  private parseFrames(data: Uint8Array) {
    const joined = new Uint8Array(this.incoming.length + data.length);
    joined.set(this.incoming); joined.set(data, this.incoming.length); this.incoming = joined;
    while (this.incoming.length >= HEADER_SIZE) {
      if (this.incoming[0] !== 0x42 || this.incoming[1] !== 0x4d || this.incoming[2] !== 1) { this.incoming = this.incoming.slice(1); continue; }
      const size = this.incoming[8];
      if (this.incoming.length < HEADER_SIZE + size) return;
      const type = this.incoming[3], id = this.incoming[4] | this.incoming[5] << 8;
      const index = this.incoming[6], count = this.incoming[7];
      const payload = this.incoming.slice(HEADER_SIZE, HEADER_SIZE + size); this.incoming = this.incoming.slice(HEADER_SIZE + size);
      if (type === 6 && count === 1 && index === 0 && payload.length === 1 && payload[0] === 1) {
        this.pendingCapabilities.get(id)?.();
        continue;
      }
      if (type === 8 && count === 1 && index === 0 && payload.length === 1 && payload[0] === 1) {
        if (!this.installing) void this.sendMicrophoneStatus().catch(error => this.onDiagnostic?.(`Could not sync microphone status: ${error instanceof Error ? error.message : String(error)}`));
        continue;
      }
      if (type === 3 && count === 1 && index === 0 && payload.length === 1) {
        this.onDiagnostic?.(`ACK frame: id=${id}, status=${payload[0]}, waiting=${this.pendingAcks.has(id)}`);
        this.pendingAcks.get(id)?.(payload[0] === 0);
        continue;
      }
      if (type === 4 && count === 1 && index === 0) {
        try { this.onAction?.(new TextDecoder().decode(payload)); }
        catch { this.onDiagnostic?.('Ignored invalid watch action payload'); }
        continue;
      }
      if (type !== 1 || count !== 1 || index !== 0 || payload.length !== 1 || payload[0] !== 1 || this.seen.has(id)) continue;
      let message = this.messages.get(id);
      if (!message) { message = { count, chunks: new Map(), timer: window.setTimeout(() => this.messages.delete(id), 10000) }; this.messages.set(id, message); }
      if (message.count !== count) continue;
      message.chunks.set(index, payload);
      if (message.chunks.size === count) {
        window.clearTimeout(message.timer); this.messages.delete(id); this.seen.add(id);
        if (this.seen.size > 128) this.seen.delete(this.seen.values().next().value!);
        void this.sendFrame(3, id, new Uint8Array([0]));
        this.onTrigger?.();
      }
    }
  }

  private async writeCharacteristic(characteristic: GattCharacteristic, data: Uint8Array) {
    const write = this.writeQueue.then(async () => {
      if (this.characteristic !== characteristic) throw new Error('Watch connection changed before writing.');
      if (characteristic.writeValueWithoutResponse) await characteristic.writeValueWithoutResponse(data);
      else await characteristic.writeValue(data);
    });
    this.writeQueue = write.catch(() => {});
    await write;
  }

  private async sendFrame(type: number, id: number, payload: Uint8Array) {
    const characteristic = this.characteristic;
    if (!characteristic) return;
    const frame = new Uint8Array(HEADER_SIZE + payload.length);
    frame.set([0x42, 0x4d, 1, type, id & 255, id >> 8, 0, 1, payload.length]); frame.set(payload, HEADER_SIZE);
    await this.writeCharacteristic(characteristic, frame);
  }

  async setMicrophoneActive(active: boolean) {
    if (this.microphoneActive === active) return;
    this.microphoneActive = active;
    if (this.connected && !this.installing) await this.sendMicrophoneStatus();
  }

  private async sendMicrophoneStatus() {
    await this.sendFrame(7, nextMessageId++ & 0xffff, new Uint8Array([this.microphoneActive ? 1 : 0]));
  }

  async installWatchApp(appSource: string, iconSource: string, onProgress: (message: string) => void) {
    if (!this.characteristic) throw new Error('Connect the Bangle.js before installing the app.');
    this.installing = true;
    try {
      await this.installWatchAppFiles(appSource, iconSource, onProgress);
    } finally {
      this.installing = false;
    }
    await this.sendMicrophoneStatus();
  }

  private async installWatchAppFiles(appSource: string, iconSource: string, onProgress: (message: string) => void) {
    if (!this.characteristic) throw new Error('Connect the Bangle.js before installing the app.');
    const rx = this.characteristic;
    const tx = await this.device!.gatt!.connect().then(server => server.getPrimaryService(UART_SERVICE)).then(service => service.getCharacteristic(UART_TX));
    let output = '';
    let waiters: Array<{ token: string; resolve: () => void; reject: (error: Error) => void; timer: number }> = [];
    const onData = (event: Event) => {
      const value = (event.target as unknown as GattCharacteristic).value;
      if (!value) return;
      output += new TextDecoder().decode(value);
      if (output.length > 4096) output = output.slice(-4096);
      waiters = waiters.filter(waiter => {
        if (/Uncaught|SyntaxError|ReferenceError|TypeError/.test(output)) { window.clearTimeout(waiter.timer); waiter.reject(new Error(output.slice(-500))); return false; }
        if (waiter.token === '>' ? output.includes('>') : waiter.token.startsWith('BM_COMPARE_')
          ? new RegExp(`(^|[\\r\\n>])\\s*${waiter.token}_(SAME|DIFF|MISSING|PRESENT)\\s*(?=\\r|\\n)`).test(output)
          : new RegExp(`(^|[\\r\\n>])\\s*${waiter.token}\\s*(?=\\r|\\n)`).test(output)) { window.clearTimeout(waiter.timer); waiter.resolve(); return false; }
        return true;
      });
    };
    tx.addEventListener('characteristicvaluechanged', onData);

    const write = async (text: string) => {
      const bytes = new TextEncoder().encode(text);
      for (let offset = 0; offset < bytes.length; offset += 20) {
        const chunk = bytes.slice(offset, offset + 20);
        await this.writeCharacteristic(rx, chunk);
      }
    };
    const waitFor = (token: string) => new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        waiters = waiters.filter(waiter => waiter.timer !== timer);
        reject(new Error(`Timed out waiting for watch response: ${token}`));
      }, 12000);
      waiters.push({ token, resolve, reject, timer });
    });
    const command = async (code: string, token: string) => {
      output = '';
      await Promise.all([waitFor(token), write(`\x10${code};print(${JSON.stringify(token)})\n`)]);
      output = '';
    };

    try {
      await tx.startNotifications();
      onProgress('Checking the watch for the current Cue app…');
      output = '';
      await Promise.all([waitFor('>'), write('\x03\x10reset();\n')]);
      const files = [
        { name: 'cue.app.js', content: appSource },
        { name: 'cue.icon.js', content: iconSource },
        { name: 'cue.info', content: JSON.stringify({ id: 'cue-memory', name: 'Cue', type: 'app', src: 'cue.app.js', icon: 'cue.img', version: '0.1.0', files: 'cue.app.js,cue.img,cue.info' }) },
      ];
      let identical = true;
      let appMissing = false;
      const filesToCompare = files.filter(file => file.name !== 'cue.icon.js');
      for (let fileIndex = 0; fileIndex < filesToCompare.length; fileIndex++) {
        const file = filesToCompare[fileIndex];
        const bytes = new TextEncoder().encode(file.content);
        const expected = JSON.stringify(Array.from(bytes, byte => String.fromCharCode(byte)).join(''))
          .replace(/[\x80-\xff]/g, character => `\\x${character.charCodeAt(0).toString(16).padStart(2, '0')}`);
        const token = `BM_COMPARE_${fileIndex}`;
        output = '';
        await Promise.all([waitFor(token), write(`\x10var s=require('Storage').read(${JSON.stringify(file.name)});print(${JSON.stringify(token)}+(s===undefined?'_MISSING':s===${expected}?'_SAME':'_DIFF'));s=undefined\n`)]);
        identical = identical && output.includes(`${token}_SAME`);
        if (file.name === 'cue.app.js') appMissing = output.includes(`${token}_MISSING`);
      }
      const imageToken = 'BM_COMPARE_IMAGE';
      output = '';
      await Promise.all([waitFor(imageToken), write(`\x10var i=E.toString(eval(${JSON.stringify(iconSource)})),s=require('Storage').read("cue.img");print(${JSON.stringify(imageToken)}+(s===i?'_SAME':'_DIFF'));i=s=undefined\n`)]);
      identical = identical && output.includes(`${imageToken}_SAME`);
      if (identical) {
        onProgress('Cue is already installed and up to date; no files need changing.');
        output = '';
        await Promise.all([waitFor('BM_BLE_READY'), write('\x10load("cue.app.js")\n')]);
        onProgress('App launched: BLE READY received.');
        return;
      }
      onProgress(appMissing ? 'Cue is not installed. Installing it now…' : 'Cue is out of date. Updating it now…');
      for (const file of files) {
        onProgress(`Uploading ${file.name}…`);
        const bytes = new TextEncoder().encode(file.content);
        const chunkSize = 48;
        for (let offset = 0; offset < bytes.length; offset += chunkSize) {
          const part = bytes.slice(offset, offset + chunkSize);
          const literal = JSON.stringify(Array.from(part, byte => String.fromCharCode(byte)).join(''))
            .replace(/[\x80-\xff]/g, character => `\\x${character.charCodeAt(0).toString(16).padStart(2, '0')}`);
          const token = `BM_${files.indexOf(file)}_${offset}`;
          const size = offset === 0 ? `,0,${bytes.length}` : `,${offset}`;
          await command(`require('Storage').write(${JSON.stringify(file.name)},${literal}${size})`, token);
        }
        onProgress(`Verifying ${file.name}…`);
        const fileIndex = files.indexOf(file);
        await command(`var s=require('Storage').read(${JSON.stringify(file.name)});if(s===undefined||s.length!==${bytes.length})throw new Error('File verification failed: size');s=undefined`, `BM_VERIFY_${fileIndex}_SIZE`);
        const verifyChunkSize = 512;
        for (let offset = 0; offset < bytes.length; offset += verifyChunkSize) {
          const part = bytes.slice(offset, offset + verifyChunkSize);
          let checksum = 0;
          for (const byte of part) checksum = (checksum + byte) >>> 0;
          await command(`var s=require('Storage').read(${JSON.stringify(file.name)},${offset},${part.length}),n=0;if(s===undefined||s.length!==${part.length})throw new Error('File verification failed: read');for(var i=0;i<s.length;i++)n=(n+s.charCodeAt(i))>>>0;if(n!==${checksum})throw new Error('File verification failed: checksum');s=undefined`, `BM_VERIFY_${fileIndex}_${offset}`);
        }
        if (file.name === 'cue.icon.js') {
          onProgress('Installing watch icon…');
          await command(`var s=require('Storage'),i=E.toString(eval(s.read("cue.icon.js")));s.write("cue.img",i);if(s.read("cue.img")!==i)throw new Error("Icon verification failed");s.erase("cue.icon.js");s=i=undefined`, 'BM_ICON_READY');
        }
      }
      onProgress('Launching app and waiting for its BLE READY signal…');
      output = '';
      await Promise.all([waitFor('BM_BLE_READY'), write('\x10load("cue.app.js")\n')]);
      onProgress('App launched: BLE READY received.');
    } finally {
      waiters.forEach(waiter => { window.clearTimeout(waiter.timer); waiter.reject(new Error('Installation ended.')); });
      tx.removeEventListener('characteristicvaluechanged', onData);
    }
  }

  async sendRawTest() {
    if (!this.characteristic) throw new Error('Connect the Bangle.js before sending the raw BLE test.');
    if (this.rawTestResolver) throw new Error('A raw BLE test is already in progress.');
    this.rawTestBuffer = '';
    let resolveRaw!: (received: boolean) => void;
    const acknowledged = new Promise<boolean | Error>(resolve => {
      resolveRaw = resolve;
      const timer = window.setTimeout(() => {
        this.rawTestResolver = undefined;
        this.onDiagnostic?.('Timed out waiting for raw ACK:TEST');
        resolve(false);
      }, 2500);
      this.rawTestResolver = received => {
        window.clearTimeout(timer);
        this.rawTestResolver = undefined;
        resolve(received);
      };
    });
    const bytes = new TextEncoder().encode('TEST');
    this.onDiagnostic?.(`Writing raw UART text to ${UART_RX}: ${Array.from(bytes).map(byte => byte.toString(16).padStart(2, '0')).join(' ')}`);
    try {
      await this.writeCharacteristic(this.characteristic, bytes);
    } catch (error) {
      resolveRaw(false);
      throw error;
    }
    if (!(await acknowledged)) throw new Error('No ACK:TEST returned from the watch.');
  }

  async sendDisplayDocument(document: unknown) {
    if (!document || typeof document !== 'object') throw new TypeError('A Cue Display Document is required.');
    const supported = await this.supportsWatchProjection();
    return this.sendDisplayText(JSON.stringify(supported ? watchDisplayDocument(document) : document));
  }

  private async supportsWatchProjection() {
    if (!this.characteristic) throw new Error('Connect the Bangle.js before sending a display document.');
    if (this.projectionSupported !== undefined) return this.projectionSupported;
    if (this.projectionProbe) return this.projectionProbe;
    const characteristic = this.characteristic;
    const probe = (async () => {
      const id = nextMessageId++ & 0xffff;
      let timer: number | undefined;
      const response = new Promise<boolean>(resolve => {
        this.pendingCapabilities.set(id, () => resolve(true));
        timer = window.setTimeout(() => resolve(false), 1500);
      });
      try {
        await this.sendFrame(6, id, new Uint8Array([1]));
        const supported = await response;
        if (this.characteristic !== characteristic) throw new Error('Watch connection changed during capability detection.');
        this.projectionSupported = supported;
        this.onDiagnostic?.(supported ? 'Watch supports compact display documents.' : 'Watch capability probe timed out; using full v1 display documents.');
        return supported;
      } finally {
        if (timer !== undefined) window.clearTimeout(timer);
        this.pendingCapabilities.delete(id);
      }
    })();
    this.projectionProbe = probe;
    try { return await probe; }
    finally { if (this.projectionProbe === probe) this.projectionProbe = undefined; }
  }

  async sendThinking() {
    if (!this.characteristic) throw new Error('Connect the Bangle.js before sending a watch status.');
    await this.sendFrame(5, nextMessageId++ & 0xffff, new Uint8Array([1]));
  }

  async sendDisplayText(text: string) {
    if (!this.characteristic) throw new Error('Connect the Bangle.js before sending display text.');
    const bytes = new TextEncoder().encode(text);
    if (bytes.length > MAX_DISPLAY_BYTES) throw new Error(`Watch display document exceeds ${MAX_DISPLAY_BYTES} UTF-8 bytes.`);
    const chunkSize = 10;
    const id = nextMessageId++ & 0xffff, count = Math.max(1, Math.ceil(bytes.length / chunkSize));
    const ackTimeoutMs = 10000 + count * 50;
    this.onDiagnostic?.(`Sending ${bytes.length} UTF-8 bytes as ${count} frame(s), id=${id}`);
    let ackStatus: boolean | Error | undefined;
    const acknowledged = new Promise<boolean | Error>(resolve => {
      this.pendingAcks.set(id, received => {
        ackStatus = received;
        resolve(received);
      });
    });
    try {
      for (let attempt = 0; attempt < 3; attempt++) {
        this.onDiagnostic?.(`Delivery attempt ${attempt + 1}/3, id=${id}`);
        for (let i = 0; i < count && ackStatus === undefined; i++) {
          if (!this.characteristic) throw new Error('Watch disconnected before receiving the result.');
          const payload = bytes.slice(i * chunkSize, (i + 1) * chunkSize);
          const frame = new Uint8Array(HEADER_SIZE + payload.length);
          frame.set([0x42, 0x4d, 1, 2, id & 255, id >> 8, i, count, payload.length]); frame.set(payload, HEADER_SIZE);
          await this.writeCharacteristic(this.characteristic, frame);
          this.onDiagnostic?.(`Wrote RX frame id=${id}, chunk=${i + 1}/${count}, bytes=${Array.from(frame, byte => byte.toString(16).padStart(2, '0')).join(' ')}`);
          if (i + 1 < count && ackStatus === undefined) await new Promise(resolve => window.setTimeout(resolve, 20));
        }
        let timer: number | undefined;
        const received = await Promise.race([
          acknowledged,
          new Promise<undefined>(resolve => {
            timer = window.setTimeout(() => resolve(undefined), ackTimeoutMs);
          }),
        ]);
        if (timer !== undefined) window.clearTimeout(timer);
        if (received instanceof Error) throw received;
        if (received === true) return;
        if (received === false) throw new Error('Watch rejected the result.');
        this.onDiagnostic?.(`ACK timeout for id=${id}`);
      }
      throw new Error('Watch did not acknowledge the result after 3 delivery attempts.');
    } finally {
      this.pendingAcks.delete(id);
    }
  }

  async send(message: string) {
    if (!this.characteristic) return;
    const data = new TextEncoder().encode(`${message}\n`);
    await this.writeCharacteristic(this.characteristic, data);
  }

  disconnect() {
    const device = this.device;
    this.clearConnection();
    device?.gatt?.disconnect();
    this.setStatus('Not connected');
  }
}
