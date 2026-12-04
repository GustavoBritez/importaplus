#nullable enable
using System;
using System.ComponentModel;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Windows.Forms;

namespace InstaladorImportaPlus;

public static class TemaImportaPlus
{
    public static readonly Color HeaderBurgundy = Color.FromArgb(46, 5, 16);        // #2E0510
    public static readonly Color BrandPrimary = Color.FromArgb(83, 6, 24);         // #530618
    public static readonly Color BrandHover = Color.FromArgb(115, 16, 40);         // #731028
    public static readonly Color BrandTintBg = Color.FromArgb(255, 240, 242);      // #FFF0F2

    public static readonly Color SurfaceBg = Color.FromArgb(245, 245, 247);        // #F5F5F7
    public static readonly Color CardWhite = Color.FromArgb(255, 255, 255);        // #FFFFFF
    public static readonly Color SecondaryBtnBg = Color.FromArgb(242, 242, 247);   // #F2F2F7
    public static readonly Color SecondaryBtnHover = Color.FromArgb(229, 229, 234);// #E5E5EA
    public static readonly Color BorderNeutral = Color.FromArgb(229, 231, 235);    // #E5E7EB
    public static readonly Color TextDark = Color.FromArgb(29, 29, 31);            // #1D1D1F
    public static readonly Color TextMuted = Color.FromArgb(110, 110, 115);        // #6E6E73

    public static readonly Color EmeraldText = Color.FromArgb(5, 150, 105);        // #059669
    public static readonly Color EmeraldTint = Color.FromArgb(236, 253, 245);      // #ECFDF5
    public static readonly Color NeutralPillBg = Color.FromArgb(243, 244, 246);    // #F3F4F6
}

public class AppleButton : Button
{
    private bool _isHovered;
    private bool _isPressed;
    private int _cornerRadius = 12;
    private Color _borderColor = Color.Transparent;
    private int _borderThickness;
    private Color _hoverBackColor = Color.Empty;

    [DesignerSerializationVisibility(DesignerSerializationVisibility.Hidden)]
    public int CornerRadius
    {
        get => _cornerRadius;
        set { _cornerRadius = Math.Max(0, value); Invalidate(); }
    }

    [DesignerSerializationVisibility(DesignerSerializationVisibility.Hidden)]
    public Color BorderColor
    {
        get => _borderColor;
        set { _borderColor = value; Invalidate(); }
    }

    [DesignerSerializationVisibility(DesignerSerializationVisibility.Hidden)]
    public int BorderThickness
    {
        get => _borderThickness;
        set { _borderThickness = Math.Max(0, value); Invalidate(); }
    }

    [DesignerSerializationVisibility(DesignerSerializationVisibility.Hidden)]
    public Color HoverBackColor
    {
        get => _hoverBackColor;
        set { _hoverBackColor = value; Invalidate(); }
    }

    public AppleButton()
    {
        SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.ResizeRedraw | ControlStyles.UserPaint, true);
        FlatStyle = FlatStyle.Flat;
        FlatAppearance.BorderSize = 0;
        Cursor = Cursors.Hand;
        Font = new Font("Segoe UI Semibold", 10F, FontStyle.Regular);
        BackColor = TemaImportaPlus.BrandPrimary;
        ForeColor = Color.White;
    }

    protected override void OnMouseEnter(EventArgs e) { _isHovered = true; Invalidate(); base.OnMouseEnter(e); }
    protected override void OnMouseLeave(EventArgs e) { _isHovered = false; _isPressed = false; Invalidate(); base.OnMouseLeave(e); }
    protected override void OnMouseDown(MouseEventArgs mevent) { _isPressed = true; Invalidate(); base.OnMouseDown(mevent); }
    protected override void OnMouseUp(MouseEventArgs mevent) { _isPressed = false; Invalidate(); base.OnMouseUp(mevent); }

    protected override void OnPaint(PaintEventArgs pevent)
    {
        var g = pevent.Graphics;
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.PixelOffsetMode = PixelOffsetMode.HighQuality;
        g.TextRenderingHint = System.Drawing.Text.TextRenderingHint.ClearTypeGridFit;

        using (var bgParent = new SolidBrush(Parent?.BackColor ?? TemaImportaPlus.CardWhite))
        {
            g.FillRectangle(bgParent, ClientRectangle);
        }

        var rect = new RectangleF(0.5f, 0.5f, Width - 1.5f, Height - 1.5f);
        using var path = CrearRoundedPath(rect, _cornerRadius);

        Color fill = BackColor;
        if (!Enabled)
        {
            fill = MezclarColor(BackColor, Color.White, 0.45f);
        }
        else if (_isPressed)
        {
            fill = ControlPaint.Dark(BackColor, 0.08f);
        }
        else if (_isHovered)
        {
            fill = _hoverBackColor != Color.Empty ? _hoverBackColor : MezclarColor(BackColor, Color.White, 0.12f);
        }

        using (var brush = new SolidBrush(fill))
        {
            g.FillPath(brush, path);
        }

        if (_borderThickness > 0 && _borderColor != Color.Transparent)
        {
            using var pen = new Pen(_borderColor, _borderThickness);
            g.DrawPath(pen, path);
        }

        Color textColor = Enabled ? ForeColor : MezclarColor(ForeColor, fill, 0.4f);
        var textRect = Rectangle.Inflate(ClientRectangle, -10, 0);
        TextFormatFlags flags = TextFormatFlags.VerticalCenter | TextFormatFlags.HorizontalCenter | TextFormatFlags.EndEllipsis;
        TextRenderer.DrawText(g, Text, Font, textRect, textColor, flags);
    }

    private static Color MezclarColor(Color baseColor, Color target, float amount)
    {
        int r = Math.Clamp((int)(baseColor.R + (target.R - baseColor.R) * amount), 0, 255);
        int g = Math.Clamp((int)(baseColor.G + (target.G - baseColor.G) * amount), 0, 255);
        int b = Math.Clamp((int)(baseColor.B + (target.B - baseColor.B) * amount), 0, 255);
        return Color.FromArgb(baseColor.A, r, g, b);
    }

    public static GraphicsPath CrearRoundedPath(RectangleF rect, float radius)
    {
        var path = new GraphicsPath();
        float d = Math.Min(radius * 2, Math.Min(rect.Width, rect.Height));
        if (d <= 0)
        {
            path.AddRectangle(rect);
            return path;
        }
        path.AddArc(rect.X, rect.Y, d, d, 180, 90);
        path.AddArc(rect.Right - d, rect.Y, d, d, 270, 90);
        path.AddArc(rect.Right - d, rect.Bottom - d, d, d, 0, 90);
        path.AddArc(rect.X, rect.Bottom - d, d, d, 90, 90);
        path.CloseFigure();
        return path;
    }
}

public class AppleCardPanel : Panel
{
    private int _cornerRadius = 20;
    private Color _borderColor = TemaImportaPlus.BorderNeutral;

    [DesignerSerializationVisibility(DesignerSerializationVisibility.Hidden)]
    public int CornerRadius
    {
        get => _cornerRadius;
        set { _cornerRadius = Math.Max(0, value); Invalidate(); }
    }

    [DesignerSerializationVisibility(DesignerSerializationVisibility.Hidden)]
    public Color BorderColor
    {
        get => _borderColor;
        set { _borderColor = value; Invalidate(); }
    }

    public AppleCardPanel()
    {
        SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.ResizeRedraw | ControlStyles.UserPaint, true);
        BorderStyle = BorderStyle.None;
        BackColor = TemaImportaPlus.CardWhite;
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        var g = e.Graphics;
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.PixelOffsetMode = PixelOffsetMode.HighQuality;

        using (var bg = new SolidBrush(Parent?.BackColor ?? TemaImportaPlus.SurfaceBg))
        {
            g.FillRectangle(bg, ClientRectangle);
        }

        var rect = new RectangleF(0.5f, 0.5f, Width - 1.5f, Height - 1.5f);
        using var path = AppleButton.CrearRoundedPath(rect, _cornerRadius);
        using (var fill = new SolidBrush(BackColor))
        {
            g.FillPath(fill, path);
        }
        using (var pen = new Pen(_borderColor, 1f))
        {
            g.DrawPath(pen, path);
        }
    }
}

public class AppleProgressBar : Control
{
    private int _value;

    [DesignerSerializationVisibility(DesignerSerializationVisibility.Hidden)]
    public int Value
    {
        get => _value;
        set
        {
            _value = Math.Clamp(value, 0, 100);
            Invalidate();
        }
    }

    public AppleProgressBar()
    {
        SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.ResizeRedraw | ControlStyles.UserPaint, true);
        Height = 6;
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        var g = e.Graphics;
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.PixelOffsetMode = PixelOffsetMode.HighQuality;

        using (var bg = new SolidBrush(Parent?.BackColor ?? TemaImportaPlus.CardWhite))
        {
            g.FillRectangle(bg, ClientRectangle);
        }

        var trackRect = new RectangleF(0.5f, 0.5f, Width - 1f, Height - 1f);
        float radius = (Height - 1f) / 2f;

        using (var trackPath = AppleButton.CrearRoundedPath(trackRect, radius))
        using (var trackBrush = new SolidBrush(Color.FromArgb(235, 236, 240)))
        {
            g.FillPath(trackBrush, trackPath);
        }

        if (_value > 0)
        {
            float fillWidth = Math.Max(Height, (Width - 1f) * (_value / 100f));
            var fillRect = new RectangleF(0.5f, 0.5f, Math.Min(fillWidth, Width - 1f), Height - 1f);
            using var fillPath = AppleButton.CrearRoundedPath(fillRect, radius);
            using var fillBrush = new SolidBrush(TemaImportaPlus.BrandPrimary);
            g.FillPath(fillBrush, fillPath);
        }
    }
}

public class AppleStatusPill : Control
{
    private Color _pillBackColor = TemaImportaPlus.NeutralPillBg;
    private Color _pillForeColor = TemaImportaPlus.TextMuted;

    [DesignerSerializationVisibility(DesignerSerializationVisibility.Hidden)]
    public Color PillBackColor
    {
        get => _pillBackColor;
        set { _pillBackColor = value; Invalidate(); }
    }

    [DesignerSerializationVisibility(DesignerSerializationVisibility.Hidden)]
    public Color PillForeColor
    {
        get => _pillForeColor;
        set { _pillForeColor = value; Invalidate(); }
    }

    public AppleStatusPill()
    {
        SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.ResizeRedraw | ControlStyles.UserPaint, true);
        Font = new Font("Segoe UI Semibold", 8.5F, FontStyle.Regular);
        Size = new Size(150, 26);
    }

    protected override void OnTextChanged(EventArgs e)
    {
        base.OnTextChanged(e);
        Invalidate();
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        var g = e.Graphics;
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.PixelOffsetMode = PixelOffsetMode.HighQuality;
        g.TextRenderingHint = System.Drawing.Text.TextRenderingHint.ClearTypeGridFit;

        using (var bg = new SolidBrush(Parent?.BackColor ?? TemaImportaPlus.CardWhite))
        {
            g.FillRectangle(bg, ClientRectangle);
        }

        Size measured = TextRenderer.MeasureText(Text, Font);
        int pillWidth = Math.Min(Width - 2, Math.Max(92, measured.Width + 24));
        int x = (Width - pillWidth) / 2;

        var rect = new RectangleF(x, 0.5f, pillWidth, Height - 1.5f);
        using var path = AppleButton.CrearRoundedPath(rect, (Height - 1.5f) / 2f);
        using (var brush = new SolidBrush(_pillBackColor))
        {
            g.FillPath(brush, path);
        }

        var textRect = new Rectangle(x, 0, pillWidth, Height);
        TextRenderer.DrawText(g, Text, Font, textRect, _pillForeColor,
            TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.EndEllipsis);
    }
}

public class AppleBrandTile : Control
{
    private Image? _brandImage;

    [DesignerSerializationVisibility(DesignerSerializationVisibility.Hidden)]
    public Image? BrandImage
    {
        get => _brandImage;
        set { _brandImage = value; Invalidate(); }
    }

    public AppleBrandTile()
    {
        SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.ResizeRedraw | ControlStyles.UserPaint, true);
        Size = new Size(68, 68);
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        var g = e.Graphics;
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.InterpolationMode = InterpolationMode.HighQualityBicubic;
        g.PixelOffsetMode = PixelOffsetMode.HighQuality;

        using (var bg = new SolidBrush(Parent?.BackColor ?? TemaImportaPlus.CardWhite))
        {
            g.FillRectangle(bg, ClientRectangle);
        }

        var rect = new RectangleF(1f, 1f, Width - 2f, Height - 2f);
        using var path = AppleButton.CrearRoundedPath(rect, 17f);

        Color baseColor = TemaImportaPlus.BrandPrimary;
        if (_brandImage is Bitmap bmp && bmp.Width > 2 && bmp.Height > 2)
        {
            baseColor = bmp.GetPixel(2, 2);
        }

        using (var fill = new SolidBrush(baseColor))
        {
            g.FillPath(fill, path);
        }

        if (_brandImage != null)
        {
            g.SetClip(path);
            float padding = 6f;
            float maxW = rect.Width - padding * 2f;
            float maxH = rect.Height - padding * 2f;
            float ratio = Math.Min(maxW / _brandImage.Width, maxH / _brandImage.Height);
            float drawW = _brandImage.Width * ratio;
            float drawH = _brandImage.Height * ratio;
            float drawX = rect.X + (rect.Width - drawW) / 2f;
            float drawY = rect.Y + (rect.Height - drawH) / 2f;
            g.DrawImage(_brandImage, drawX, drawY, drawW, drawH);
            g.ResetClip();
        }

        using var borderPen = new Pen(Color.FromArgb(25, 0, 0, 0), 1f);
        g.DrawPath(borderPen, path);
    }
}
