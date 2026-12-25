import React, { FC, useState } from 'react';
import { Save, UnlockIcon, DownloadsIcon, Reset } from 'components/_icons';
import styles from './styles.module.scss';

interface Props {
  hasCheckbox?: boolean;
  showSaveInDownloadList?: boolean;
  downloadListLabel?: string;
  onDownload?: () => void;
  selectedCount?: number;
  downloadLoading?: boolean;
  downloadDisabled?: boolean;
  downloadTooltip?: string;
  onUnlockSelected?: () => void;
  unlockDisabled?: boolean;
  unlockLoading?: boolean;
  onResetChecklist?: () => void;
  checklistLoading?: boolean;
}

export const Controller: FC<Props> = ({
  hasCheckbox = true,
  showSaveInDownloadList = true,
  downloadListLabel = 'Save in Downloadlist',
  onDownload,
  selectedCount = 0,
  downloadLoading = false,
  downloadDisabled = false,
  downloadTooltip,
  onUnlockSelected,
  unlockDisabled = false,
  unlockLoading = false,
  onResetChecklist,
  checklistLoading = false
}: Props): JSX.Element => {
  let iconColor = '#8F8F8F';

  return (
    <div className={styles.table_controllers}>
      {onResetChecklist && (
        <div className={styles.checklistActions}>
          <span>{selectedCount} selected</span>
          <button
            type="button"
            className={styles.checklistReset}
            onClick={onResetChecklist}
            disabled={selectedCount === 0 || checklistLoading}>
            <Reset />
            Reset selection
          </button>
        </div>
      )}

      {hasCheckbox && (
        <div className={styles.select_all}>
          <input
            type="checkbox"
            // onChange={handleChange}
            name="select-all"
            id="select_all"
          />
        </div>
      )}

      <div className={styles.controller_list}>
        {showSaveInDownloadList && (
          <button
            type="button"
            className={styles.wishlist}
            disabled={!selectedCount}
            title={selectedCount ? downloadListLabel : 'Select rows to add to Downloadlist'}>
            <Save color={iconColor} />
            <span>{downloadListLabel}</span>
          </button>
        )}
        <button
          type="button"
          className={styles.unlock}
          disabled={!selectedCount || unlockDisabled || unlockLoading}
          onClick={() => {
            if (selectedCount && !unlockDisabled && !unlockLoading) {
              onUnlockSelected?.();
            }
          }}>
          <UnlockIcon color="#10b981" />
          <span>{unlockLoading ? 'Unlocking...' : 'Unlock'}</span>
        </button>
        <button
          type="button"
          className={styles.download}
          disabled={!selectedCount || downloadLoading || downloadDisabled}
          onClick={() => {
            if (selectedCount && !downloadLoading && !downloadDisabled) {
              onDownload?.();
            }
          }}
          aria-label="Download selected rows"
          title={downloadTooltip ?? (selectedCount ? 'Download selected rows' : 'Select rows to download')}>
          <DownloadsIcon color={iconColor} />
          <span>{downloadLoading ? 'Preparing CSV...' : 'Download'}</span>
        </button>
      </div>
    </div>
  );
};
