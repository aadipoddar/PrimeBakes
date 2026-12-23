// Bluetooth Classic (SPP) thermal printing through the Web Serial API.
// Works in Chrome on Android 138+ and in desktop Chrome/Edge. The printer must be paired in the OS first.
window.webSerialPrinter = (function () {
    const sppUuid = '00001101-0000-1000-8000-00805f9b34fb';
    const prefix = 'webserial-';
    let activePort = null;
    let activeAddress = '';

    const isSupported = () => 'serial' in navigator;

    const toDevice = (index) => ({
        name: 'Bluetooth Printer ' + (index + 1),
        address: prefix + index,
        isPaired: true
    });

    async function disconnect() {
        const port = activePort;
        activePort = null;
        activeAddress = '';
        if (!port) return;
        try { await port.close(); }
        catch (error) { console.warn('Printer close failed:', error); }
    }

    // Must be called from a button click, because the browser shows its own device chooser.
    async function discover() {
        try {
            await navigator.serial.requestPort({ filters: [{ bluetoothServiceClassId: sppUuid }] });
        }
        catch (error) {
            if (error.name !== 'NotFoundError') throw error; // NotFoundError = chooser cancelled
        }

        const ports = await navigator.serial.getPorts();
        return ports.map((_, index) => toDevice(index));
    }

    async function connect(address) {
        const ports = await navigator.serial.getPorts();
        const port = ports[Number(address.replace(prefix, ''))];
        if (!port) return false;

        await disconnect();

        try {
            await port.open({ baudRate: 9600 });
        }
        catch (error) {
            console.warn('Printer open failed:', error);
            return false;
        }

        activePort = port;
        activeAddress = address;
        port.addEventListener('disconnect', () => { if (activePort === port) disconnect(); }, { once: true });
        return true;
    }

    async function send(data) {
        if (!activePort || !activePort.writable) return false;

        let writer;
        try {
            writer = activePort.writable.getWriter();
            await writer.write(data);
            writer.releaseLock();
            return true;
        }
        catch (error) {
            console.warn('Printer write failed:', error);
            writer?.releaseLock();
            await disconnect();
            return false;
        }
    }

    return {
        isSupported,
        isConnected: () => activePort !== null,
        address: () => activeAddress,
        name: () => activeAddress ? toDevice(Number(activeAddress.replace(prefix, ''))).name : '',
        discover,
        connect,
        disconnect,
        send
    };
})();
