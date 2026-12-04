using System;
using System.Drawing;
using System.Windows.Forms;
using AdminImportaPlus.BLL;

namespace AdminImportaPlus.GUI;

public partial class FrmLogin : Form
{
    private const string PlaceholderUsuario = "Ingrese usuario";
    private const string PlaceholderPassword = "Ingrese contraseña";
    private static readonly Color ColorPlaceholder = Color.FromArgb(142, 142, 147);

    private readonly AdminGestorBLL _gestor;
    private bool _usuarioEsPlaceholder;
    private bool _passwordEsPlaceholder;

    public FrmLogin()
    {
        InitializeComponent();
        TemaImportaPlus.AplicarIconoApp(this);
        Text = "IMPORTA+ 0.1";
        _gestor = new AdminGestorBLL();

        ConfigurarPlaceholders();

        Shown += (_, _) => ActiveControl = null;
        btnIngresar.Click += async (_, _) => await EjecutarLoginAsync();
    }

    private void ConfigurarPlaceholders()
    {
        EstablecerPlaceholderUsuario();
        EstablecerPlaceholderPassword();

        txtUsuario.Enter += (_, _) => LimpiarPlaceholderUsuario();
        txtUsuario.MouseDown += (_, _) => LimpiarPlaceholderUsuario();
        txtUsuario.Leave += (_, _) =>
        {
            if (string.IsNullOrWhiteSpace(txtUsuario.Text))
            {
                EstablecerPlaceholderUsuario();
            }
        };

        txtPassword.Enter += (_, _) => LimpiarPlaceholderPassword();
        txtPassword.MouseDown += (_, _) => LimpiarPlaceholderPassword();
        txtPassword.Leave += (_, _) =>
        {
            if (string.IsNullOrEmpty(txtPassword.Text))
            {
                EstablecerPlaceholderPassword();
            }
        };
    }

    private void EstablecerPlaceholderUsuario()
    {
        _usuarioEsPlaceholder = true;
        txtUsuario.Text = PlaceholderUsuario;
        txtUsuario.ForeColor = ColorPlaceholder;
    }

    private void LimpiarPlaceholderUsuario()
    {
        if (!_usuarioEsPlaceholder) return;
        _usuarioEsPlaceholder = false;
        txtUsuario.Clear();
        txtUsuario.ForeColor = TemaImportaPlus.TextDark;
    }

    private void EstablecerPlaceholderPassword()
    {
        _passwordEsPlaceholder = true;
        txtPassword.UseSystemPasswordChar = false;
        txtPassword.Text = PlaceholderPassword;
        txtPassword.ForeColor = ColorPlaceholder;
    }

    private void LimpiarPlaceholderPassword()
    {
        if (!_passwordEsPlaceholder) return;
        _passwordEsPlaceholder = false;
        txtPassword.Clear();
        txtPassword.ForeColor = TemaImportaPlus.TextDark;
        txtPassword.UseSystemPasswordChar = true;
    }

    private async System.Threading.Tasks.Task EjecutarLoginAsync()
    {
        btnIngresar.Enabled = false;
        btnIngresar.Text = "Verificando...";

        try
        {
            string usuario = _usuarioEsPlaceholder ? string.Empty : txtUsuario.Text;
            string password = _passwordEsPlaceholder ? string.Empty : txtPassword.Text;

            var (exito, mensaje, verificacionDV) = await _gestor.IniciarSesionAsync(
                usuario,
                password);

            if (!exito || verificacionDV == null)
            {
                MessageBox.Show(mensaje, "Acceso Denegado", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return;
            }

            int seccionInicial = 0;

            if (verificacionDV.SaltoDetectado)
            {
                using var frmAlerta = new FrmAlertaDigitoVerificador(_gestor, verificacionDV);
                var decision = frmAlerta.ShowDialog(this);

                if (frmAlerta.AccionElegida == AccionAlertaDV.Cancelar || decision == DialogResult.Cancel)
                {
                    return;
                }

                if (frmAlerta.AccionElegida == AccionAlertaDV.IrARestoreBackup)
                {
                    seccionInicial = FrmPanelAdmin.SeccionRestoreSupabase;
                }
            }

            Hide();
            using (var frmPanel = new FrmPanelAdmin(_gestor, seccionInicial))
            {
                frmPanel.ShowDialog();
            }
            EstablecerPlaceholderUsuario();
            EstablecerPlaceholderPassword();
            Show();
            ActiveControl = null;
        }
        catch (Exception ex)
        {
            MessageBox.Show("Error durante el inicio de sesión: " + ex.Message, "Error", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
        finally
        {
            btnIngresar.Enabled = true;
            btnIngresar.Text = "Ingresar al Panel";
        }
    }
}
