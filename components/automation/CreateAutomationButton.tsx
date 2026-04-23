'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { NewAutomationDialog } from './NewAutomationDialog';
import { useTranslations } from 'next-intl';

export function CreateAutomationButton() {
    const t = useTranslations('Automation');
    const [open, setOpen] = useState(false);

    return (
        <>
            <button onClick={() => setOpen(true)} className="h-8 px-3 rounded-lg text-[13px] font-medium bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-1.5 transition-colors">
                <Plus className="h-4 w-4" /> {t('new_automation_btn')}
            </button>
            <NewAutomationDialog open={open} onOpenChange={setOpen} />
        </>
    );
}