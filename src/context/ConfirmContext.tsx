import React, { createContext, useContext, useState, useCallback } from 'react';
import ConfirmDialog from '../components/ConfirmDialog';

interface ConfirmOptions {
    title?: string;
    message: string;
}

interface ConfirmContextType {
    confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextType | undefined>(undefined);

export const ConfirmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [dialogState, setDialogState] = useState<{ open: boolean; title: string; message: string }>({
        open: false,
        title: '',
        message: ''
    });

    const [resolvePromise, setResolvePromise] = useState<(value: boolean) => void>(() => {});

    const confirm = useCallback((options: ConfirmOptions) => {
        setDialogState({
            open: true,
            title: options.title || 'Confirmación Requerida',
            message: options.message
        });

        return new Promise<boolean>((resolve) => {
            setResolvePromise(() => resolve);
        });
    }, []);

    const handleConfirm = () => {
        setDialogState(prev => ({ ...prev, open: false }));
        resolvePromise(true);
    };

    const handleCancel = () => {
        setDialogState(prev => ({ ...prev, open: false }));
        resolvePromise(false);
    };

    return (
        <ConfirmContext.Provider value={{ confirm }}>
            {children}
            {/* Asegúrate de que este componente exista en tu carpeta components */}
            <ConfirmDialog 
                open={dialogState.open}
                title={dialogState.title}
                message={dialogState.message}
                onConfirm={handleConfirm}
                onCancel={handleCancel}
            />
        </ConfirmContext.Provider>
    );
};

export const useConfirm = () => {
    const context = useContext(ConfirmContext);
    if (!context) throw new Error('useConfirm debe usarse dentro de un ConfirmProvider');
    return context;
};
