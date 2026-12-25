import React, { FC, useState } from 'react';
import { Save, UnlockIcon, DownloadsIcon } from 'components/_icons';
import styles from './styles.module.scss';

interface Props {
  hasCheckbox?: boolean;
  showSaveInDownloadList?: boolean;
  downloadListLabel?: string;
  onDownload?: () => void;
  selectedCount?: number;
}

export const Controller: FC<Props> = ({
  hasCheckbox = true,
  showSaveInDownloadList = true,
  downloadListLabel = 'Save in Downloadlist',
  onDownload,
  selectedCount = 0
}: Props): JSX.Element => {
  let iconColor = '#8F8F8F';

  return (
    <div className={styles.table_controllers}>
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
        <button type="button" className={styles.unlock} disabled={!selectedCount}>
          <UnlockIcon color="#10b981" />
          <span>Unlock</span>
        </button>
        <button
          type="button"
          className={styles.download}
          disabled={!selectedCount}
          onClick={() => {
            if (selectedCount) {
              onDownload?.();
            }
          }}
          aria-label="Download selected rows"
          title={selectedCount ? 'Download selected rows' : 'Select rows to download'}>
          <DownloadsIcon color={iconColor} />
          <span>Download</span>
        </button>
      </div>
    </div>
  );
};
