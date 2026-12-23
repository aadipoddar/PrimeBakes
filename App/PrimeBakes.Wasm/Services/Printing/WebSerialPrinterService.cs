using Microsoft.JSInterop;

using PrimeBakes.Shared.Services.Printing;

using System.Text;

namespace PrimeBakes.Wasm.Services.Printing;

/// <summary>
/// Bluetooth thermal printing in the browser through the Web Serial API (webSerialPrinter.js).
/// </summary>
public class WebSerialPrinterService(IJSRuntime jsRuntime) : IBluetoothPrinterService
{
	// WebAssembly can call JavaScript synchronously, which the interface properties need
	private readonly IJSInProcessRuntime _js = (IJSInProcessRuntime)jsRuntime;

	public bool IsSupported => _js.Invoke<bool>("webSerialPrinter.isSupported");

	// The browser does not report whether the Bluetooth radio is on
	public bool IsEnabled => IsSupported;

	public bool IsConnected => _js.Invoke<bool>("webSerialPrinter.isConnected");
	public string ConnectedPrinterName => _js.Invoke<string>("webSerialPrinter.name");
	public string ConnectedPrinterAddress => _js.Invoke<string>("webSerialPrinter.address");

	public async Task<List<BluetoothDeviceInfo>> DiscoverDevicesAsync(CancellationToken cancellationToken = default) =>
		await _js.InvokeAsync<List<BluetoothDeviceInfo>>("webSerialPrinter.discover", cancellationToken);

	public async Task<bool> ConnectAsync(string address) =>
		await _js.InvokeAsync<bool>("webSerialPrinter.connect", address);

	public async Task DisconnectAsync() =>
		await _js.InvokeVoidAsync("webSerialPrinter.disconnect");

	public async Task<bool> SendDataAsync(byte[] data) =>
		data is { Length: > 0 } && await _js.InvokeAsync<bool>("webSerialPrinter.send", data);

	public async Task<bool> PrintTextAsync(string text)
	{
		if (string.IsNullOrWhiteSpace(text))
			return false;

		// Initialize, text, three line feeds, full cut
		byte[] data = [0x1B, 0x40, .. Encoding.UTF8.GetBytes(text), 0x0A, 0x0A, 0x0A, 0x1D, 0x56, 0x00];
		return await SendDataAsync(data);
	}

	public Task<bool> RequestPermissionsAsync() => Task.FromResult(IsSupported);
}
