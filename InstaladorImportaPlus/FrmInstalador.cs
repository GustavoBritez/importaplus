#nullable enable
using System;
using System.Drawing;
using System.Threading.Tasks;
using System.Windows.Forms;

namespace InstaladorImportaPlus;

public sealed class FrmInstalador : Form
{
    private readonly AppleCardPanel _card = new();
    private readonly AppleBrandTile _brandTile = new();
    private readonly Label _lblTitulo = new();
    private readonly AppleStatusPill _pillEstado = new();
    private readonly AppleProgressBar _progreso = new();
    private readonly AppleButton _btnPrincipal = new();
    private readonly AppleButton _btnSecundario = new();
    private readonly CheckBox _chkRestablecerDatos = new();
    private readonly LinkLabel _lnkDesinstalar = new();

    private bool _ocupado;
    private bool _recienFinalizado;

    public FrmInstalador()
    {
        ConstruirInterfaz();
        ActualizarEstadoUI();
    }

    private void ConstruirInterfaz()
    {
        Text = GestorInstalacion.NombreApp;
        StartPosition = FormStartPosition.CenterScreen;
        FormBorderStyle = FormBorderStyle.FixedSingle;
        MaximizeBox = false;
        MinimizeBox = true;
        BackColor = TemaImportaPlus.SurfaceBg;
        ClientSize = new Size(372, 368);
        Font = new Font("Segoe UI", 9.5F, FontStyle.Regular);

        Icon? ico = GestorInstalacion.CargarIconoEmbebido();
        if (ico != null) Icon = ico;

        _card.Location = new Point(22, 22);
        _card.Size = new Size(328, 324);
        _card.CornerRadius = 20;
        _card.BackColor = TemaImportaPlus.CardWhite;
        _card.BorderColor = TemaImportaPlus.BorderNeutral;

        _brandTile.Size = new Size(68, 68);
        _brandTile.Location = new Point((_card.Width - 68) / 2, 26);
        _brandTile.BrandImage = GestorInstalacion.CargarLogoEmbebido();

        _lblTitulo.Text = GestorInstalacion.NombreApp;
        _lblTitulo.Font = new Font("Segoe UI Semibold", 15.5F, FontStyle.Regular);
        _lblTitulo.ForeColor = TemaImportaPlus.BrandPrimary;
        _lblTitulo.BackColor = TemaImportaPlus.CardWhite;
        _lblTitulo.TextAlign = ContentAlignment.MiddleCenter;
        _lblTitulo.Location = new Point(16, 104);
        _lblTitulo.Size = new Size(_card.Width - 32, 30);

        _pillEstado.Location = new Point((_card.Width - 180) / 2, 138);
        _pillEstado.Size = new Size(180, 26);

        _progreso.Location = new Point(34, 178);
        _progreso.Size = new Size(_card.Width - 68, 6);
        _progreso.Visible = false;

        _btnPrincipal.Location = new Point(26, 194);
        _btnPrincipal.Size = new Size(_card.Width - 52, 42);
        _btnPrincipal.CornerRadius = 12;
        _btnPrincipal.BackColor = TemaImportaPlus.BrandPrimary;
        _btnPrincipal.HoverBackColor = TemaImportaPlus.BrandHover;
        _btnPrincipal.ForeColor = Color.White;
        _btnPrincipal.Click += async (_, _) => await EjecutarAccionPrincipalAsync();

        _btnSecundario.Location = new Point(26, 244);
        _btnSecundario.Size = new Size(_card.Width - 52, 40);
        _btnSecundario.CornerRadius = 12;
        _btnSecundario.BackColor = TemaImportaPlus.SecondaryBtnBg;
        _btnSecundario.HoverBackColor = TemaImportaPlus.SecondaryBtnHover;
        _btnSecundario.ForeColor = TemaImportaPlus.TextDark;
        _btnSecundario.BorderColor = TemaImportaPlus.BorderNeutral;
        _btnSecundario.BorderThickness = 1;
        _btnSecundario.Click += async (_, _) => await EjecutarAccionSecundariaAsync();

        _chkRestablecerDatos.Text = "Restablecer datos";
        _chkRestablecerDatos.AutoSize = true;
        _chkRestablecerDatos.Font = new Font("Segoe UI", 8.5F, FontStyle.Regular);
        _chkRestablecerDatos.ForeColor = TemaImportaPlus.TextMuted;
        _chkRestablecerDatos.BackColor = TemaImportaPlus.CardWhite;
        _chkRestablecerDatos.Location = new Point(28, 294);
        _chkRestablecerDatos.Cursor = Cursors.Hand;

        _lnkDesinstalar.Text = "Desinstalar";
        _lnkDesinstalar.AutoSize = true;
        _lnkDesinstalar.Font = new Font("Segoe UI", 8.5F, FontStyle.Regular);
        _lnkDesinstalar.LinkColor = TemaImportaPlus.TextMuted;
        _lnkDesinstalar.ActiveLinkColor = TemaImportaPlus.BrandPrimary;
        _lnkDesinstalar.LinkBehavior = LinkBehavior.HoverUnderline;
        _lnkDesinstalar.BackColor = TemaImportaPlus.CardWhite;
        _lnkDesinstalar.Location = new Point(_card.Width - 88, 295);
        _lnkDesinstalar.Click += async (_, _) => await EjecutarDesinstalacionAsync();

        _card.Controls.Add(_brandTile);
        _card.Controls.Add(_lblTitulo);
        _card.Controls.Add(_pillEstado);
        _card.Controls.Add(_progreso);
        _card.Controls.Add(_btnPrincipal);
        _card.Controls.Add(_btnSecundario);
        _card.Controls.Add(_chkRestablecerDatos);
        _card.Controls.Add(_lnkDesinstalar);

        Controls.Add(_card);
    }

    private void ActualizarEstadoUI()
    {
        bool instalado = GestorInstalacion.EstaInstalado();

        _btnPrincipal.Enabled = !_ocupado;
        _btnSecundario.Enabled = !_ocupado;
        _chkRestablecerDatos.Enabled = !_ocupado;
        _lnkDesinstalar.Enabled = !_ocupado;

        if (_ocupado) return;

        _progreso.Visible = false;

        if (!instalado)
        {
            _pillEstado.Text = "No instalado";
            _pillEstado.PillBackColor = TemaImportaPlus.NeutralPillBg;
            _pillEstado.PillForeColor = TemaImportaPlus.TextMuted;

            _btnPrincipal.Text = "Instalar";
            _btnSecundario.Text = "Reinstalar";
            _chkRestablecerDatos.Visible = false;
            _lnkDesinstalar.Visible = false;
        }
        else if (_recienFinalizado)
        {
            _pillEstado.Text = "● Instalado";
            _pillEstado.PillBackColor = TemaImportaPlus.EmeraldTint;
            _pillEstado.PillForeColor = TemaImportaPlus.EmeraldText;

            _btnPrincipal.Text = "Abrir";
            _btnSecundario.Text = "Reinstalar";
            _chkRestablecerDatos.Visible = true;
            _lnkDesinstalar.Visible = true;
        }
        else
        {
            _pillEstado.Text = "● Instalado";
            _pillEstado.PillBackColor = TemaImportaPlus.EmeraldTint;
            _pillEstado.PillForeColor = TemaImportaPlus.EmeraldText;

            _btnPrincipal.Text = "Reinstalar";
            _btnSecundario.Text = "Abrir";
            _chkRestablecerDatos.Visible = true;
            _lnkDesinstalar.Visible = true;
        }
    }

    private async Task EjecutarAccionPrincipalAsync()
    {
        if (_ocupado) return;

        bool instalado = GestorInstalacion.EstaInstalado();

        if (!instalado)
        {
            await EjecutarInstalacionAsync(esReinstalacion: false);
        }
        else if (_recienFinalizado)
        {
            AbrirYCerrar();
        }
        else
        {
            await EjecutarInstalacionAsync(esReinstalacion: true);
        }
    }

    private async Task EjecutarAccionSecundariaAsync()
    {
        if (_ocupado) return;

        bool instalado = GestorInstalacion.EstaInstalado();

        if (!instalado || _recienFinalizado)
        {
            await EjecutarInstalacionAsync(esReinstalacion: true);
        }
        else
        {
            AbrirYCerrar();
        }
    }

    private async Task EjecutarInstalacionAsync(bool esReinstalacion)
    {
        _ocupado = true;
        _progreso.Value = 0;
        _progreso.Visible = true;
        _btnPrincipal.Enabled = false;
        _btnSecundario.Enabled = false;
        _chkRestablecerDatos.Enabled = false;
        _lnkDesinstalar.Enabled = false;

        _pillEstado.Text = esReinstalacion ? "Reinstalando..." : "Instalando...";
        _pillEstado.PillBackColor = TemaImportaPlus.BrandTintBg;
        _pillEstado.PillForeColor = TemaImportaPlus.BrandPrimary;

        var progreso = new Progress<(int Porcentaje, string Estado)>(info =>
        {
            _progreso.Value = info.Porcentaje;
            _pillEstado.Text = info.Estado;
        });

        try
        {
            bool restablecer = esReinstalacion && _chkRestablecerDatos.Checked;
            await GestorInstalacion.InstalarAsync(esReinstalacion, restablecer, progreso);
            _recienFinalizado = true;
            _chkRestablecerDatos.Checked = false;
        }
        catch (Exception ex)
        {
            MessageBox.Show(ex.Message, GestorInstalacion.NombreApp, MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
        finally
        {
            _ocupado = false;
            ActualizarEstadoUI();
        }
    }

    private async Task EjecutarDesinstalacionAsync()
    {
        if (_ocupado) return;

        var confirmar = MessageBox.Show(
            $"¿Desinstalar {GestorInstalacion.NombreApp}?",
            GestorInstalacion.NombreApp,
            MessageBoxButtons.YesNo,
            MessageBoxIcon.Question);

        if (confirmar != DialogResult.Yes) return;

        _ocupado = true;
        _progreso.Value = 0;
        _progreso.Visible = true;
        _btnPrincipal.Enabled = false;
        _btnSecundario.Enabled = false;
        _chkRestablecerDatos.Enabled = false;
        _lnkDesinstalar.Enabled = false;

        _pillEstado.Text = "Desinstalando...";
        _pillEstado.PillBackColor = TemaImportaPlus.BrandTintBg;
        _pillEstado.PillForeColor = TemaImportaPlus.BrandPrimary;

        var progreso = new Progress<(int Porcentaje, string Estado)>(info =>
        {
            _progreso.Value = info.Porcentaje;
            _pillEstado.Text = info.Estado;
        });

        try
        {
            await GestorInstalacion.DesinstalarAsync(progreso);
            _recienFinalizado = false;
        }
        catch (Exception ex)
        {
            MessageBox.Show(ex.Message, GestorInstalacion.NombreApp, MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
        finally
        {
            _ocupado = false;
            ActualizarEstadoUI();
        }
    }

    private void AbrirYCerrar()
    {
        try
        {
            GestorInstalacion.AbrirAplicacion();
            Close();
        }
        catch (Exception ex)
        {
            MessageBox.Show(ex.Message, GestorInstalacion.NombreApp, MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }
}
