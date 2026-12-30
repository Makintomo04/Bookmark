import useSWR from "swr";
import { fetcher, swrOptions } from "@/lib/fetcher"
import { accountState, useSignedIn } from "./useSignedIn"

export default function useFavourite() {
  const signedIn = useSignedIn()
  const { data, error, isLoading, mutate } = useSWR(signedIn ? `/api/favourites` : null, fetcher, swrOptions);

  const hasFavourited = (id:string) => {
    if(data?.favouriteIds?.includes(id)){
      return true
    }else{
      return false
    
    }
  }


  return {
    favourites: data?.favouriteIds || [],
    ...accountState(signedIn, isLoading, error),
    hasFavourited,
    mutate,
  };
}