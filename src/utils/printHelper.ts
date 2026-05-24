/**
 * GESTOR DE IMPRESIÓN CORPORATIVA (Iframe Aislado)
 */

export const imprimirArea = (elementId: string) => {
    const contenido = document.getElementById(elementId);
    
    if (!contenido) {
        console.error(`❌ Error: No se encontró el elemento con ID: ${elementId}`);
        return;
    }

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    
    if (doc) {
        doc.open();
        doc.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Formulario de Movimiento</title>
                <script src="https://cdn.tailwindcss.com"></script>
                <style>
                    @media print {
                        @page {
                            size: letter landscape; 
                            margin: 5mm; /* Margen físico mínimo de impresora */
                        }
                        body {
                            margin: 0;
                            padding: 0;
                            -webkit-print-color-adjust: exact !important;
                            print-color-adjust: exact !important;
                            background-color: white !important;
                        }
                        /* CLASE MAESTRA PARA OCULTAR ELEMENTOS */
                        .no-print {
                            display: none !important;
                        }
                    }
                </style>
            </head>
            <body>
                ${contenido.innerHTML}
            </body>
            </html>
        `);
        doc.close();

        iframe.contentWindow?.focus();
        setTimeout(() => {
            iframe.contentWindow?.print();
            setTimeout(() => {
                document.body.removeChild(iframe);
            }, 1000);
        }, 500);
    }
};
