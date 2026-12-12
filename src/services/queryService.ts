import appStore from '../stores/appStore';
import { addQuery, deleteQuery, loadQueries, setQueryPinned, updateQuery } from '../helpers/queryStorage';
import type { QueryShowIn } from '../helpers/queryStorage';

class QueryService {
  public getState() {
    return appStore.getState().queryState;
  }

  private get app() {
    return appStore.getState().dailyNotesState.app;
  }

  public async getMyAllQueries() {
    const data = await loadQueries(this.app);
    appStore.dispatch({
      type: 'SET_QUERIES',
      payload: {
        queries: data,
      },
    });
    return data;
  }

  public getQueryById(id: string) {
    for (const q of this.getState().queries) {
      if (q.id === id) {
        return q;
      }
    }
  }

  public pushQuery(query: Model.Query) {
    appStore.dispatch({
      type: 'INSERT_QUERY',
      payload: {
        query: {
          ...query,
        },
      },
    });
  }

  public editQuery(query: Model.Query) {
    appStore.dispatch({
      type: 'UPDATE_QUERY',
      payload: query,
    });
  }

  public async deleteQuery(queryId: string) {
    await deleteQuery(this.app, queryId);
    appStore.dispatch({
      type: 'DELETE_QUERY_BY_ID',
      payload: {
        id: queryId,
      },
    });
  }

  public async createQuery(title: string, querystring: string, showIn: QueryShowIn = 'sidebar', random = false) {
    return addQuery(this.app, title, querystring, showIn, random);
  }

  public async updateQuery(queryId: string, title: string, querystring: string, showIn: QueryShowIn, random: boolean) {
    return updateQuery(this.app, queryId, { title, querystring, showIn, random });
  }

  public async pinQuery(queryId: string) {
    return setQueryPinned(this.app, queryId, true);
  }

  public async unpinQuery(queryId: string) {
    return setQueryPinned(this.app, queryId, false);
  }
}

const queryService = new QueryService();

export default queryService;
