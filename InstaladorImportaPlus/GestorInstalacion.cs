#nullable enable
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;
using System.Text;
using System.Threading.Tasks;
using Microsoft.Win32;

namespace InstaladorImportaPlus;

public static class GestorInstalacion
{
    public const string NombreApp = "IMPORTA+ 0.1";
    public const string VersionApp = "0.1";
    public const string NombreEjecutable = "AdminImportaPlus.exe";
    private const string RecursoPayload = "InstaladorImportaPlus.payload.zip";
    private const string RecursoIcono = "InstaladorImportaPlus.favicon.ico";
    private const string RecursoLogo = "InstaladorImportaPlus.icon.png";
    private const string ClaveRegistroUninstall = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\ImportaPlus";

    public static string CarpetaInstalacion =>
        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "ImportaPlus");

    public static string RutaEjecutableInstalado => Path.Combine(CarpetaInstalacion, NombreEjecutable);
    public static string RutaIconoInstalado => Path.Combine(CarpetaInstalacion, "favicon.ico");
    public static string RutaAccesoEscritorio =>
        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), $"{NombreApp}.lnk");
    public static string CarpetaMenuInicio =>
        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), NombreApp);
    public static string RutaAccesoMenuInicio => Path.Combine(CarpetaMenuInicio, $"{NombreApp}.lnk");

    public static bool EstaInstalado() => File.Exists(RutaEjecutableInstalado);

    public static Icon? CargarIconoEmbebido()
    {
        try
        {
            using Stream? s = Assembly.GetExecutingAssembly().GetManifestResourceStream(RecursoIcono);
            if (s != null) return new Icon(s);
        }
        catch { }
        return null;
    }

    public static Image? CargarLogoEmbebido()
    {
        try
        {
            using Stream? s = Assembly.GetExecutingAssembly().GetManifestResourceStream(RecursoLogo);
            if (s != null) return Image.FromStream(s);
        }
        catch { }
        return null;
    }

    public static async Task InstalarAsync(
        bool esReinstalacion,
        bool restablecerDatos,
        IProgress<(int Porcentaje, string Estado)> progreso)
    {
        await Task.Run(async () =>
        {
            progreso.Report((8, esReinstalacion ? "Cerrando instancia..." : "Preparando..."));
            await CerrarInstanciasActivasAsync();

            progreso.Report((18, esReinstalacion ? "Limpiando instalación..." : "Creando carpeta..."));
            Directory.CreateDirectory(CarpetaInstalacion);

            if (esReinstalacion)
            {
                EliminarArchivoSiExiste(RutaEjecutableInstalado);
                EliminarArchivoSiExiste(RutaIconoInstalado);
                EliminarArchivoSiExiste(RutaAccesoEscritorio);
                EliminarArchivoSiExiste(RutaAccesoMenuInicio);

                if (restablecerDatos)
                {
                    string dataDir = Path.Combine(CarpetaInstalacion, "Data");
                    if (Directory.Exists(dataDir))
                    {
                        Directory.Delete(dataDir, recursive: true);
                    }
                }
            }

            progreso.Report((28, esReinstalacion ? "Reinstalando..." : "Instalando..."));
            ExtraerPayload(restablecerDatos, p =>
            {
                int mapped = 28 + (int)(p * 0.54);
                progreso.Report((mapped, esReinstalacion ? "Reinstalando..." : "Instalando..."));
            });

            // Garantizar siempre favicon.ico en la carpeta instalada
            ExtraerIconoEmbebidoADisco(RutaIconoInstalado);

            progreso.Report((86, "Creando accesos..."));
            CrearAccesoDirecto(RutaAccesoEscritorio, RutaEjecutableInstalado, CarpetaInstalacion, RutaIconoInstalado, NombreApp);
            Directory.CreateDirectory(CarpetaMenuInicio);
            CrearAccesoDirecto(RutaAccesoMenuInicio, RutaEjecutableInstalado, CarpetaInstalacion, RutaIconoInstalado, NombreApp);

            progreso.Report((94, "Registrando aplicación..."));
            string scriptUninstall = EscribirScriptDesinstalacion();
            RegistrarEnWindows(scriptUninstall);
            NotificarCambioIconosShell();

            progreso.Report((100, "Listo"));
        });
    }

    public static async Task DesinstalarAsync(IProgress<(int Porcentaje, string Estado)> progreso)
    {
        await Task.Run(async () =>
        {
            progreso.Report((15, "Cerrando instancia..."));
            await CerrarInstanciasActivasAsync();

            progreso.Report((45, "Quitando accesos..."));
            EliminarArchivoSiExiste(RutaAccesoEscritorio);
            EliminarArchivoSiExiste(RutaAccesoMenuInicio);
            try
            {
                if (Directory.Exists(CarpetaMenuInicio))
                    Directory.Delete(CarpetaMenuInicio, recursive: true);
            }
            catch { }

            progreso.Report((70, "Quitando registro..."));
            try
            {
                Registry.CurrentUser.DeleteSubKeyTree(ClaveRegistroUninstall, throwOnMissingSubKey: false);
            }
            catch { }

            progreso.Report((90, "Eliminando archivos..."));
            if (Directory.Exists(CarpetaInstalacion))
            {
                Directory.Delete(CarpetaInstalacion, recursive: true);
            }

            NotificarCambioIconosShell();
            progreso.Report((100, "Desinstalado"));
        });
    }

    public static void AbrirAplicacion()
    {
        if (!File.Exists(RutaEjecutableInstalado)) return;
        Process.Start(new ProcessStartInfo
        {
            FileName = RutaEjecutableInstalado,
            WorkingDirectory = CarpetaInstalacion,
            UseShellExecute = true
        });
    }

    private static void ExtraerPayload(bool restablecerDatos, Action<double> onProgress)
    {
        using Stream? zipStream = Assembly.GetExecutingAssembly().GetManifestResourceStream(RecursoPayload);
        if (zipStream == null)
        {
            throw new InvalidOperationException("No se encontró el paquete embebido de AdminImportaPlus.");
        }

        using var archive = new ZipArchive(zipStream, ZipArchiveMode.Read);
        int total = Math.Max(1, archive.Entries.Count);
        int processed = 0;

        string rootFull = Path.GetFullPath(CarpetaInstalacion);

        foreach (var entry in archive.Entries)
        {
            processed++;
            onProgress((double)processed / total);

            string relPath = entry.FullName.Replace('/', Path.DirectorySeparatorChar);
            if (string.IsNullOrWhiteSpace(relPath)) continue;

            string destPath = Path.GetFullPath(Path.Combine(rootFull, relPath));
            if (!destPath.StartsWith(rootFull, StringComparison.OrdinalIgnoreCase)) continue;

            if (entry.FullName.EndsWith("/") || entry.FullName.EndsWith("\\"))
            {
                Directory.CreateDirectory(destPath);
                continue;
            }

            string? destDir = Path.GetDirectoryName(destPath);
            if (!string.IsNullOrEmpty(destDir)) Directory.CreateDirectory(destDir);

            bool esArchivoData = relPath.StartsWith("Data" + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase);
            if (esArchivoData && !restablecerDatos && File.Exists(destPath))
            {
                continue;
            }

            entry.ExtractToFile(destPath, overwrite: true);
        }
    }

    private static void ExtraerIconoEmbebidoADisco(string destino)
    {
        using Stream? s = Assembly.GetExecutingAssembly().GetManifestResourceStream(RecursoIcono);
        if (s == null) return;
        using var fs = new FileStream(destino, FileMode.Create, FileAccess.Write, FileShare.None);
        s.CopyTo(fs);
    }

    private static string EscribirScriptDesinstalacion()
    {
        string path = Path.Combine(CarpetaInstalacion, "uninstall.ps1");
        string script = $$"""
Add-Type -AssemblyName System.Windows.Forms
$resp = [System.Windows.Forms.MessageBox]::Show("¿Desinstalar {{NombreApp}}?", "{{NombreApp}}", [System.Windows.Forms.MessageBoxButtons]::YesNo, [System.Windows.Forms.MessageBoxIcon]::Question)
if ($resp -ne [System.Windows.Forms.DialogResult]::Yes) { exit 0 }

Get-Process -Name "AdminImportaPlus" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 300

$desktop = [Environment]::GetFolderPath("DesktopDirectory")
$programs = [Environment]::GetFolderPath("Programs")
Remove-Item -Path (Join-Path $desktop "{{NombreApp}}.lnk") -Force -ErrorAction SilentlyContinue
Remove-Item -Path (Join-Path $programs "{{NombreApp}}") -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -Path "HKCU:\{{ClaveRegistroUninstall}}" -Recurse -Force -ErrorAction SilentlyContinue

$installDir = Join-Path $env:LOCALAPPDATA "ImportaPlus"
Start-Process -FilePath "cmd.exe" -ArgumentList "/c ping 127.0.0.1 -n 2 > nul & rmdir /s /q `"$installDir`"" -WindowStyle Hidden
""";
        File.WriteAllText(path, script, new UTF8Encoding(false));
        return path;
    }

    private static void RegistrarEnWindows(string scriptUninstall)
    {
        long bytes = 0;
        foreach (string file in Directory.EnumerateFiles(CarpetaInstalacion, "*", SearchOption.AllDirectories))
        {
            try { bytes += new FileInfo(file).Length; } catch { }
        }
        int estimatedKb = (int)Math.Max(1, bytes / 1024);

        using var key = Registry.CurrentUser.CreateSubKey(ClaveRegistroUninstall);
        key.SetValue("DisplayName", NombreApp, RegistryValueKind.String);
        key.SetValue("DisplayVersion", VersionApp, RegistryValueKind.String);
        key.SetValue("Publisher", "Importa+", RegistryValueKind.String);
        key.SetValue("InstallLocation", CarpetaInstalacion, RegistryValueKind.String);
        key.SetValue("DisplayIcon", RutaIconoInstalado, RegistryValueKind.String);
        key.SetValue("UninstallString", $"powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File \"{scriptUninstall}\"", RegistryValueKind.String);
        key.SetValue("EstimatedSize", estimatedKb, RegistryValueKind.DWord);
        key.SetValue("NoModify", 1, RegistryValueKind.DWord);
        key.SetValue("NoRepair", 1, RegistryValueKind.DWord);
    }

    private static async Task CerrarInstanciasActivasAsync()
    {
        string nombreProceso = Path.GetFileNameWithoutExtension(NombreEjecutable);
        foreach (var proc in Process.GetProcessesByName(nombreProceso))
        {
            try
            {
                if (!proc.HasExited)
                {
                    proc.CloseMainWindow();
                    if (!proc.WaitForExit(1500))
                    {
                        proc.Kill(entireProcessTree: true);
                        proc.WaitForExit(2500);
                    }
                }
            }
            catch { }
            finally
            {
                proc.Dispose();
            }
        }
        await Task.Delay(250);
    }

    private static void EliminarArchivoSiExiste(string ruta)
    {
        try
        {
            if (File.Exists(ruta)) File.Delete(ruta);
        }
        catch { }
    }

    private static void CrearAccesoDirecto(string shortcutPath, string targetPath, string workingDir, string iconPath, string description)
    {
        var link = (IShellLinkW)new ShellLink();
        link.SetPath(targetPath);
        link.SetWorkingDirectory(workingDir);
        link.SetDescription(description);
        link.SetIconLocation(iconPath, 0);

        var file = (IPersistFile)link;
        file.Save(shortcutPath, false);
    }

    [DllImport("shell32.dll")]
    private static extern void SHChangeNotify(int wEventId, uint uFlags, IntPtr dwItem1, IntPtr dwItem2);

    private static void NotificarCambioIconosShell()
    {
        try
        {
            SHChangeNotify(0x08000000, 0x0000, IntPtr.Zero, IntPtr.Zero);
        }
        catch { }
    }

    [ComImport]
    [Guid("00021401-0000-0000-C000-000000000046")]
    private class ShellLink { }

    [ComImport]
    [InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    [Guid("000214F9-0000-0000-C000-000000000046")]
    private interface IShellLinkW
    {
        void GetPath([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszFile, int cchMaxPath, IntPtr pfd, int fFlags);
        void GetIDList(out IntPtr ppidl);
        void SetIDList(IntPtr pidl);
        void GetDescription([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszName, int cchMaxName);
        void SetDescription([MarshalAs(UnmanagedType.LPWStr)] string pszName);
        void GetWorkingDirectory([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszDir, int cchMaxPath);
        void SetWorkingDirectory([MarshalAs(UnmanagedType.LPWStr)] string pszDir);
        void GetArguments([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszArgs, int cchMaxPath);
        void SetArguments([MarshalAs(UnmanagedType.LPWStr)] string pszArgs);
        void GetHotkey(out short pwHotkey);
        void SetHotkey(short wHotkey);
        void GetShowCmd(out int piShowCmd);
        void SetShowCmd(int iShowCmd);
        void GetIconLocation([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszIconPath, int cchIconPath, out int piIcon);
        void SetIconLocation([MarshalAs(UnmanagedType.LPWStr)] string pszIconPath, int iIcon);
        void SetRelativePath([MarshalAs(UnmanagedType.LPWStr)] string pszPathRel, int dwReserved);
        void Resolve(IntPtr hwnd, int fFlags);
        void SetPath([MarshalAs(UnmanagedType.LPWStr)] string pszFile);
    }
}
