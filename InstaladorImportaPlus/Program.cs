using System;
using System.Windows.Forms;

namespace InstaladorImportaPlus;

internal static class Program
{
    [STAThread]
    static void Main()
    {
        ApplicationConfiguration.Initialize();
        Application.Run(new FrmInstalador());
    }
}
