import React, { createContext, useContext, useState } from 'react';
import { useQuery } from '@apollo/client';

import GET_ALL_CHANNELS from '../../../../pages/api/query/youtube/get-channels.query.gql';

const ChannelsContext = createContext({
  channels: null,
  setOffset: (value: number) => {},
  offset: null,
  refetch: null,
  setCategory: null,
  setLocation: null,
  setIsUnlocked: null,
  loading: null,
  total: null,
  searchText: null,
  setSearchText: null
});

function ChannelsProvider({ children }) {
  const [category, setCategory] = useState<string>(null);
  const [location, setLocation] = useState<string>(null);
  const [isUnlocked, setIsUnlocked] = useState<boolean | null>(null);
  const [searchText, setSearchText] = useState<string>(null);

  const [limit, setLimit] = useState<number>(10);
  const [offset, setOffset] = useState<number>(0);

  const { data, error, loading, refetch } = useQuery(GET_ALL_CHANNELS, {
    variables: {
      data: {
        socialblade_category: category,
        location: location,
        isUnlocked,
        searchText,
        limit,
        offset: offset
      }
    }
  });

  const channels = data?.getAllChannels?.channels ?? [];

  return (
    <ChannelsContext.Provider
      value={{
        channels,
        setOffset,
        offset,
        refetch,
        setCategory,
        setLocation,
        setIsUnlocked,
        loading,
        total: data?.getAllChannels?.totalCount ?? 0,
        searchText,
        setSearchText
      }}>
      {children}
    </ChannelsContext.Provider>
  );
}

const useChannels = () => useContext(ChannelsContext);

export { ChannelsProvider, useChannels };
