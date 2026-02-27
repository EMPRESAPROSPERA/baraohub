import { useEffect, useState } from 'react';
import { DataBindingService, DataContext } from '../services/DataBindingService';

/**
 * useDataBinding
 * React hook to resolve dynamic tags {{tag}} in a string.
 * Handles the async nature of fetching data from Supabase/Auth.
 */
export const useDataBinding = (content: string, context: DataContext = {}) => {
  const [resolvedContent, setResolvedContent] = useState(content);

  useEffect(() => {
    let isMounted = true;

    if (!content || !content.includes('{{')) {
        setResolvedContent(content);
        return;
    }

    const resolve = async () => {
        const result = await DataBindingService.parseAsync(content, context);
        if (isMounted) {
            setResolvedContent(result);
        }
    };

    resolve();

    return () => {
        isMounted = false;
    };
  }, [content, context]); // Depend on content/context to re-run

  return resolvedContent;
};
