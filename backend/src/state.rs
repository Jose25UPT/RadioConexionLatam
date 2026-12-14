use std::sync::Arc;

use sqlx::{MySqlPool, PgPool};

use crate::config::Config;

#[derive(Clone)]
pub struct AppState {
    pub pg: PgPool,
    pub mysql: Option<MySqlPool>,
    pub config: Arc<Config>,
}
