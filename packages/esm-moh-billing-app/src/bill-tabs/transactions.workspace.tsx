import React, { useEffect } from 'react';
import { TextInput, Button, Dropdown } from '@carbon/react';
import styles from './transactions-workspace.scss';
import { z } from 'zod';
import { type MappedTransaction, saveTransaction, usePatientTransactions } from './transactions.resource';
import { showSnackbar, Workspace2, type Workspace2DefinitionProps } from '@openmrs/esm-framework';
import { useTranslation } from 'react-i18next';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

interface TransactionsWorkspaceProps {
  transaction: MappedTransaction | null | undefined;
  onSuccess?: () => void;
}

const TransactionsWorkspace: React.FC<Workspace2DefinitionProps<TransactionsWorkspaceProps>> = ({
  workspaceProps: { transaction, onSuccess },
  closeWorkspace,
}) => {
  const { t } = useTranslation();
  const transactionSchema = z.object({
    patientAccount: z
      .object({
        patient: z
          .object({
            uuid: z.string().optional(),
            person: z
              .object({
                display: z.string().optional(),
                gender: z.string().optional(),
                age: z.number().optional(),
              })
              .optional(),
          })
          .optional(),
      })
      .optional(),
    patient: z
      .object({
        uuid: z.string().optional(),
        person: z
          .object({
            display: z.string().optional(),
            gender: z.string().optional(),
            age: z.number().optional(),
          })
          .optional(),
        display: z.string().optional(),
      })
      .optional(),
    patientName: z.string().optional(),
    patientDisplay: z.string().optional(),

    amount: z.number().optional(),
    collector: z
      .object({
        person: z
          .object({
            display: z.string().optional(),
            uuid: z.string().optional(),
          })
          .optional(),
      })
      .optional(),
    collectedBy: z.string().optional(),
    collected_by: z.string().optional(),
    collectedByName: z.string().optional(),
    transactionDate: z.string().optional(),
    date: z.string().optional(),
  });
  const { mutateTransactionsList } = usePatientTransactions();

  const parsed = transaction ? transactionSchema.safeParse(transaction) : ({ success: false } as const);

  const initialAmount = parsed.success && typeof parsed.data.amount === 'number' ? Math.abs(parsed.data.amount) : null;

  const txnDateRaw = parsed.success ? parsed.data.transactionDate || parsed.data.date || '' : '';
  let initialDate = '';
  if (txnDateRaw) {
    const d = new Date(txnDateRaw);
    if (!isNaN(d.getTime())) {
      initialDate = d.toISOString().slice(0, 10);
    }
  }

  const formSchema = z.object({
    amount: z.preprocess((v) => {
      if (v === '' || v === null || v === undefined) {
        return null;
      }
      const n = Number(v);
      return isNaN(n) ? v : n;
    }, z.number().min(0).nullable()),
    transactionDate: z.preprocess((v) => {
      if (v === '' || v === null || v === undefined) {
        return null;
      }
      return String(v);
    }, z.string().nullable()),
  });

  // Add reason to form schema
  const enhancedFormSchema = formSchema.extend({
    reason: z.preprocess((v) => {
      if (v === '' || v === null || v === undefined) {
        return null;
      }
      return String(v);
    }, z.string().nullable()),
  });

  type FormValues = z.infer<typeof enhancedFormSchema>;

  const { control, handleSubmit, reset, formState } = useForm<FormValues>({
    resolver: zodResolver(enhancedFormSchema),
    defaultValues: {
      amount: initialAmount,
      transactionDate: initialDate || null,
      reason: transaction?.reason || null,
    },
  });

  useEffect(() => {
    reset({ amount: initialAmount, transactionDate: initialDate || null, reason: transaction?.reason || null });
  }, [transaction?.id, transaction?.reason, initialAmount, initialDate, reset]);

  const onSubmit = async (values: FormValues) => {
    const payload = {
      amount: values.amount !== null ? values.amount : null,
      transactionDate: values.transactionDate || null,
      reason: values.reason || null,
    };

    try {
      await saveTransaction(payload, transaction?.transactionId);
      showSnackbar({ kind: 'success', title: t('transactionSaved', 'Transaction Saved') });
      if (onSuccess) {
        onSuccess();
      }
      closeWorkspace();
      mutateTransactionsList();
    } catch (error) {
      showSnackbar({ kind: 'error', title: t('saveFailed', 'Save Failed') });
    }
  };

  return (
    <Workspace2 title={t('editTransaction', 'Edit Transaction')}>
      <form className={styles.container} onSubmit={handleSubmit(onSubmit)}>
        <div className={styles.content}>
          <TextInput id="patient-name" labelText="Patient name" value={transaction?.patientName} readOnly />

          <Controller
            control={control}
            name="amount"
            render={({ field, fieldState }) => (
              <TextInput
                id="amount"
                labelText="Amount"
                type="number"
                value={field.value === null ? '' : String(field.value)}
                onChange={(e: any) => field.onChange(e.target.value)}
                invalid={!!fieldState.error}
                invalidText={fieldState.error?.message}
              />
            )}
          />

          <TextInput id="collected-by" labelText="Collected by" value={transaction?.collectedBy} readOnly />

          {(() => {
            const reasonItems = [
              { id: 'Bill Payment', label: t('billPayment', 'Bill Payment') },
              { id: 'deposit', label: t('deposit', 'deposit') },
              { id: 'withdrawal', label: t('withdrawal', 'withdrawal') },
            ];

            return (
              <Controller
                control={control}
                name="reason"
                render={({ field }) => (
                  <Dropdown
                    id="reasonFilter"
                    className={styles.dropdown}
                    selectedItem={reasonItems.find((it) => it.id === field.value) || null}
                    label=""
                    titleText={t('reason', 'Reason') + ':'}
                    items={reasonItems}
                    itemToString={(item) => (item ? item.label : '')}
                    onChange={({ selectedItem }) => field.onChange(selectedItem?.id ?? null)}
                    size="lg"
                  />
                )}
              />
            );
          })()}
          <Controller
            control={control}
            name="transactionDate"
            render={({ field, fieldState }) => (
              <TextInput
                id="transaction-date"
                labelText="Date"
                type="date"
                value={field.value || ''}
                onChange={(e: any) => field.onChange(e.target.value)}
                invalid={!!fieldState.error}
                invalidText={fieldState.error?.message}
              />
            )}
          />
        </div>

        <div className={styles.actionsRow}>
          <Button
            kind="secondary"
            onClick={() => {
              if (onSuccess) {
                onSuccess();
              }
              closeWorkspace();
            }}
            type="button"
          >
            Close
          </Button>
          <Button kind="primary" type="submit">
            Save
          </Button>
        </div>
      </form>
    </Workspace2>
  );
};

export default TransactionsWorkspace;
