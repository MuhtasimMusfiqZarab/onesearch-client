import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Modal from 'components/general/modal';
import { Filter, Reset } from 'components/_icons';
import { Pagination, Table, Dropdown, Tab, SearchBox, NotFound } from 'components/general';
import { YoutubeTableEnum } from 'components/utils/enum';
import styles from './styles.module.scss';
import { useCurrentUser } from 'components/_context/user/current-user';
import { useChannels, useCountries, useCategories } from 'components/_context/youtube';
import { searchNavElements } from 'components/utils/resolver/navigation/tab';

import { useApolloClient, useMutation, useQuery } from '@apollo/client';
import UNLOCK_YOUTUBE_LEAD from '../../../../../pages/api/mutation/youtube/unlock-youtube-lead.gql';
import UNLOCK_YOUTUBE_LEADS from '../../../../../pages/api/mutation/youtube/unlock-youtube-leads.gql';
import GET_CHECKLIST from '../../../../../pages/api/query/checklist/get-checklist.gql';
import ADD_TO_CHECKLIST from '../../../../../pages/api/mutation/checklist/add-to-checklist.gql';
import REMOVE_FROM_CHECKLIST from '../../../../../pages/api/mutation/checklist/remove-from-checklist.gql';
import CLEAR_CHECKLIST from '../../../../../pages/api/mutation/checklist/clear-checklist.gql';
import GET_UNLOCKED_YOUTUBE_CHANNELS_CSV from '../../../../../pages/api/query/youtube/get-unlocked-youtube-channels-csv.gql';
import GET_LOCKED_YOUTUBE_CHANNELS_COUNT from '../../../../../pages/api/query/youtube/get-locked-youtube-channels-count.gql';

export default function Index() {
  const { currentUser, loading: loadingUser } = useCurrentUser();
  const {
    channels,
    setOffset,
    setCategory,
    offset,
    setLocation,
    setIsUnlocked,
    loading,
    total,
    searchText,
    setSearchText
  } = useChannels();
  const { countries } = useCountries();
  const { categories } = useCategories();
  const [filtersModalIsOpen, setFiltersModalIsOpen] = useState(false);
  const [unlockModalIsOpen, setUnlockModalIsOpen] = useState(false);
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null);
  const [unlockedItems, setUnlockedItems] = useState<{ id: string }[]>([]);
  const [unlockRequestErrorMessage, setUnlockRequestErrorMessage] = useState('');
  const [filterResetKey, setFilterResetKey] = useState(0);
  const [selectedChannelIds, setSelectedChannelIds] = useState<string[]>([]);
  const [checklistErrorMessage, setChecklistErrorMessage] = useState('');
  const [csvDownloadLoading, setCsvDownloadLoading] = useState(false);

  const apolloClient = useApolloClient();
  const [unlockYoutubeLead, { loading: unlockLoading }] = useMutation(UNLOCK_YOUTUBE_LEAD);
  const [unlockYoutubeLeads, { loading: bulkUnlockLoading }] = useMutation(UNLOCK_YOUTUBE_LEADS);
  const [addToChecklist] = useMutation(ADD_TO_CHECKLIST);
  const [removeFromChecklist] = useMutation(REMOVE_FROM_CHECKLIST);
  const [clearChecklist] = useMutation(CLEAR_CHECKLIST);
  const {
    data: checklistData,
    loading: checklistLoading,
    error: checklistQueryError
  } = useQuery(GET_CHECKLIST, {
    variables: { platform: 'Youtube' },
    skip: !currentUser?.id
  });
  const {
    data: lockedCountData,
    loading: unlockStatusLoading,
    error: unlockStatusError,
    refetch: refetchUnlockStatus
  } = useQuery(GET_LOCKED_YOUTUBE_CHANNELS_COUNT, {
    variables: { input: { channelIds: selectedChannelIds } },
    skip: !currentUser?.id || selectedChannelIds.length === 0,
    fetchPolicy: 'network-only'
  });
  const lockedChannelCount = lockedCountData?.getLockedYoutubeChannelsCount;
  const isUnlocking = unlockLoading || bulkUnlockLoading;
  const downloadDisabled =
    selectedChannelIds.length === 0 ||
    unlockStatusLoading ||
    Boolean(unlockStatusError) ||
    lockedChannelCount !== 0;
  const unlockDisabled =
    !currentUser?.id ||
    selectedChannelIds.length === 0 ||
    unlockStatusLoading ||
    Boolean(unlockStatusError) ||
    typeof lockedChannelCount !== 'number' ||
    lockedChannelCount === 0;
  const downloadTooltip =
    selectedChannelIds.length > 0 &&
    !unlockStatusLoading &&
    !unlockStatusError &&
    typeof lockedChannelCount === 'number' &&
    lockedChannelCount > 0
      ? 'Unlock all selected YouTube channels to download the CSV'
      : undefined;
  const unlockErrorMessage = unlockRequestErrorMessage;

  useEffect(() => {
    if (checklistData?.getChecklist) {
      setSelectedChannelIds(checklistData.getChecklist.itemIds);
    }
  }, [checklistData]);

  const resetFilters = () => {
    setSearchText(null);
    setCategory(null);
    setLocation(null);
    setIsUnlocked(null);
    setOffset(0);
    setFilterResetKey((key) => key + 1);
  };

  const resetChecklist = async () => {
    setChecklistErrorMessage('');

    try {
      const { data } = await clearChecklist({ variables: { platform: 'Youtube' } });
      setSelectedChannelIds(data?.clearChecklist?.itemIds ?? []);
    } catch (checklistError) {
      setChecklistErrorMessage(
        checklistError instanceof Error ? checklistError.message : String(checklistError)
      );
    }
  };

  const downloadSelectedChannels = async () => {
    if (!selectedChannelIds.length) return;

    setChecklistErrorMessage('');
    setCsvDownloadLoading(true);
    try {
      const { data } = await apolloClient.query({
        query: GET_UNLOCKED_YOUTUBE_CHANNELS_CSV,
        variables: { input: { channelIds: selectedChannelIds } },
        fetchPolicy: 'network-only'
      });
      const csvContent = data?.getUnlockedYoutubeChannelsCsv;
      if (typeof csvContent !== 'string') {
        throw new Error('The CSV export returned no data.');
      }

      const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `youtube-channels-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (downloadError) {
      setChecklistErrorMessage(
        downloadError instanceof Error ? downloadError.message : String(downloadError)
      );
    } finally {
      setCsvDownloadLoading(false);
    }
  };

  const updateChecklistSelection = async (ids: (string | number)[]) => {
    const nextIds = Array.from(new Set(ids.map(String)));
    const additions = nextIds.filter((id) => !selectedChannelIds.includes(id));
    const removals = selectedChannelIds.filter((id) => !nextIds.includes(id));

    if (additions.length === 0 && removals.length === 0) return;

    const previousIds = selectedChannelIds;
    setSelectedChannelIds(nextIds);
    setChecklistErrorMessage('');

    try {
      if (additions.length > 0) {
        await addToChecklist({
          variables: { input: { platform: 'Youtube', itemIds: additions } }
        });
      } else {
        await removeFromChecklist({
          variables: { input: { platform: 'Youtube', itemIds: removals } }
        });
      }
    } catch (checklistError) {
      setSelectedChannelIds(previousIds);
      setChecklistErrorMessage(
        checklistError instanceof Error ? checklistError.message : String(checklistError)
      );
    }
  };

  const promptToUnlock = (id: string) => {
    setUnlockRequestErrorMessage('');
    setSelectedChannelId(id);
    setUnlockModalIsOpen(true);
  };

  const promptToUnlockSelected = () => {
    if (unlockDisabled) return;

    setUnlockRequestErrorMessage('');
    setSelectedChannelId(null);
    setUnlockModalIsOpen(true);
  };

  const unlockLead = async () => {
    const isBulkUnlock = selectedChannelId === null;
    if (
      !currentUser?.id ||
      (isBulkUnlock && (selectedChannelIds.length === 0 || unlockDisabled))
    ) {
      return;
    }

    setUnlockRequestErrorMessage('');
    try {
      if (selectedChannelId) {
        await unlockYoutubeLead({
          variables: {
            input: { youtubeId: selectedChannelId }
          },
          update(cache) {
            cache.evict({ id: 'ROOT_QUERY', fieldName: 'getAllChannels' });
            cache.evict({ id: 'ROOT_QUERY', fieldName: 'currentUser' });
          }
        });

        setUnlockedItems((items) =>
          items.some((item) => item.id === selectedChannelId)
            ? items
            : [...items, { id: selectedChannelId }]
        );
      } else {
        const { data } = await unlockYoutubeLeads({
          variables: { input: { youtubeIds: selectedChannelIds } },
          update(cache) {
            cache.evict({ id: 'ROOT_QUERY', fieldName: 'getAllChannels' });
            cache.evict({ id: 'ROOT_QUERY', fieldName: 'currentUser' });
          }
        });
        const newlyUnlockedIds: string[] = (data?.unlockYoutubeLeads ?? []).map(
          ({ youtubeId }) => youtubeId
        );
        setUnlockedItems((items) =>
          Array.from(new Set([...items.map((item) => item.id), ...newlyUnlockedIds])).map(
            (id) => ({ id })
          )
        );
      }

      if (selectedChannelId && selectedChannelIds.length > 0) {
        try {
          await refetchUnlockStatus();
        } catch (statusError) {
          setChecklistErrorMessage(
            statusError instanceof Error ? statusError.message : String(statusError)
          );
        }
      }
      if (!selectedChannelId) {
        await resetChecklist();
      }
      setUnlockModalIsOpen(false);
      setSelectedChannelId(null);
    } catch (unlockRequestError) {
      setUnlockRequestErrorMessage(
        unlockRequestError instanceof Error
          ? unlockRequestError.message
          : String(unlockRequestError)
      );
    }
  };

  return (
    <>
      <div className={styles.container__element_inner}>
        <Tab items={searchNavElements} />
        {currentUser || channels !== null ? (
          <div className={styles.filterContainer}>
            <div className={styles.filterContainer_inner}>
              <div className={styles.search_wrap}>
                <SearchBox searchText={searchText} setSearchText={setSearchText} />

                <button type="button" className={styles.reset_form} onClick={resetFilters}>
                  <Reset />
                  Reset
                </button>

                <button onClick={() => setFiltersModalIsOpen(true)} className={styles.filtersToggle}>
                  <Filter />
                </button>
              </div>

              <div className={styles.filterItems}>
                <Dropdown
                  key={`category-${filterResetKey}`}
                  title="Category"
                  setItem={setCategory}
                  setOffset={setOffset}
                  items={categories}
                  isSearch={true}
                />

                <Dropdown
                  key={`country-${filterResetKey}`}
                  title="Countries"
                  setItem={setLocation}
                  setOffset={setOffset}
                  items={countries}
                  isSearch={true}
                />
                <Dropdown
                  key={`status-${filterResetKey}`}
                  title="Status"
                  setItem={(status) =>
                    setIsUnlocked(status === 'Unlocked' ? true : status === 'Locked' ? false : null)
                  }
                  setOffset={setOffset}
                  items={['Unlocked', 'Locked']}
                  isSearch={false}
                  resetLabel="All"
                />
              </div>
              <div className={styles.filterItems}>{/* <Slider /> */}</div>
            </div>

            <div className={styles.container}>
              <div className={styles.container__table}>
                {(checklistErrorMessage || checklistQueryError || unlockStatusError) && (
                  <p role="alert">
                    {checklistErrorMessage ||
                      checklistQueryError?.message ||
                      unlockStatusError?.message}
                  </p>
                )}
                {channels?.length > 0 && !checklistLoading && (
                  <Table
                    items={channels}
                    headersEnums={YoutubeTableEnum}
                    parentRoute="/dashboard/search/youtube"
                    downloadListLabel="Add to Downloadlist"
                    isLocked={true}
                    forceLocked={!currentUser?.id}
                    colorUnlockedRows
                    linkKey="channel_name"
                    unlockedItems={unlockedItems}
                    onUnlock={currentUser?.id ? promptToUnlock : undefined}
                    selectedRowIds={selectedChannelIds}
                    onSelectionChange={updateChecklistSelection}
                    onUnlockSelected={promptToUnlockSelected}
                    unlockDisabled={unlockDisabled}
                    unlockLoading={isUnlocking}
                    onDownloadSelected={downloadSelectedChannels}
                    downloadLoading={csvDownloadLoading}
                    downloadDisabled={downloadDisabled}
                    downloadTooltip={downloadTooltip}
                    onResetChecklist={currentUser?.id ? resetChecklist : undefined}
                    checklistLoading={checklistLoading}
                  />
                )}
                {(loading || checklistLoading) && (
                  <Table
                    items={channels}
                    headersEnums={YoutubeTableEnum}
                    downloadListLabel="Add to Downloadlist"
                    selectedRowIds={selectedChannelIds}
                    onUnlockSelected={promptToUnlockSelected}
                    unlockDisabled={unlockDisabled}
                    unlockLoading={isUnlocking}
                    onDownloadSelected={downloadSelectedChannels}
                    downloadLoading={csvDownloadLoading}
                    downloadDisabled={downloadDisabled}
                    downloadTooltip={downloadTooltip}
                    onResetChecklist={currentUser?.id ? resetChecklist : undefined}
                    checklistLoading={checklistLoading}
                    loading
                  />
                )}
                {!loading && channels?.length === 0 && <NotFound />}
              </div>

              {channels?.length !== 0 && (
                <div className={styles.container__pagination}>
                  <Pagination total={total} setOffset={setOffset} offset={offset} />
                </div>
              )}
            </div>
          </div>
        ) : (
          <NotFound />
        )}
      </div>

      {/* filter modal */}
      <Modal isOpen={filtersModalIsOpen} setIsOpen={setFiltersModalIsOpen}>
        <div className={styles.edit_filters}>
          <h3>Edit Filters</h3>
          <div className={styles.filterItems}>
            <Dropdown
              key={`modal-category-${filterResetKey}`}
              title="Category"
              setItem={setCategory}
              setOffset={setOffset}
              items={categories}
              isSearch={true}
              isInline={true}
            />

            <Dropdown
              key={`modal-country-${filterResetKey}`}
              title="Countries"
              setItem={setLocation}
              setOffset={setOffset}
              items={countries}
              isSearch={true}
              isInline={true}
            />
            <Dropdown
              key={`modal-status-${filterResetKey}`}
              title="Status"
              setItem={(status) =>
                setIsUnlocked(status === 'Unlocked' ? true : status === 'Locked' ? false : null)
              }
              setOffset={setOffset}
              items={['Unlocked', 'Locked']}
              isSearch={false}
              isInline={true}
              resetLabel="All"
            />
          </div>
          <div className="text-center">
            <button
              type="submit"
              className="btn_fill_secondary"
              onClick={() => setFiltersModalIsOpen(false)}>
              Apply Filter
            </button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={unlockModalIsOpen} setIsOpen={setUnlockModalIsOpen}>
        <div className={styles.edit_filters}>
          {unlockErrorMessage ? (
            <div className={styles.unlockErrorState}>
              <p role="alert">{unlockErrorMessage}</p>
              <Link href="/dashboard/credit/add" className="btn btn_fill_secondary">
                Buy Credit
              </Link>
            </div>
          ) : (
            <>
              <h3>
                {selectedChannelId
                  ? 'Unlock this row?'
                  : `Unlock ${lockedChannelCount ?? 0} selected channel${lockedChannelCount === 1 ? '' : 's'}?`}
              </h3>
              <p>
                {selectedChannelId
                  ? 'Would you like to unlock access to this YouTube channel?'
                  : `Would you like to unlock access to ${lockedChannelCount ?? 0} YouTube channel${lockedChannelCount === 1 ? '' : 's'}?`}
              </p>
              {!selectedChannelId && (
                <p>
                  This will deduct {lockedChannelCount ?? 0} credit
                  {lockedChannelCount === 1 ? '' : 's'}.
                </p>
              )}
              <div className={`${styles.unlockActions} text-center`}>
                <button
                  type="button"
                  className="btn_fill_secondary"
                  onClick={() => setUnlockModalIsOpen(false)}
                  disabled={isUnlocking}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn_fill_secondary"
                  onClick={unlockLead}
                  disabled={
                    isUnlocking ||
                    !currentUser?.id ||
                    (!selectedChannelId && unlockDisabled)
                  }>
                  {isUnlocking ? 'Unlocking...' : 'Unlock'}
                </button>
              </div>
            </>
          )}
        </div>
      </Modal>
    </>
  );
}
