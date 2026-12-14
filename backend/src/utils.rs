use std::collections::{HashMap, HashSet};

use unicode_normalization::char::is_combining_mark;
use unicode_normalization::UnicodeNormalization;

/// Genera un slug SEO-friendly, sin acentos ni caracteres especiales.
pub fn slugify(texto: &str) -> String {
    let normalized: String = texto
        .to_lowercase()
        .nfd()
        .filter(|c| !is_combining_mark(*c))
        .collect();

    let mut out = String::with_capacity(normalized.len());
    let mut last_dash = false;
    for ch in normalized.chars() {
        if ch.is_ascii_alphanumeric() {
            out.push(ch);
            last_dash = false;
        } else if !last_dash && !out.is_empty() {
            out.push('-');
            last_dash = true;
        }
    }
    let slug = out.trim_matches('-').to_string();
    if slug.is_empty() {
        "noticia".to_string()
    } else {
        slug
    }
}

/// Quita etiquetas HTML para calcular tiempo de lectura y búsquedas simples.
pub fn strip_tags(html: &str) -> String {
    let mut out = String::with_capacity(html.len());
    let mut inside = false;
    for ch in html.chars() {
        match ch {
            '<' => inside = true,
            '>' => {
                inside = false;
                out.push(' ');
            }
            _ if !inside => out.push(ch),
            _ => {}
        }
    }
    out.replace("&nbsp;", " ")
}

/// Tiempo de lectura estimado: 200 palabras por minuto.
pub fn reading_time(html: &str) -> i32 {
    let words = strip_tags(html)
        .split_whitespace()
        .filter(|w| !w.is_empty())
        .count();
    if words == 0 {
        0
    } else {
        (words as f64 / 200.0).ceil() as i32
    }
}

/// Limpia HTML de CKEditor conservando las etiquetas y atributos necesarios.
pub fn sanitize_html(html: &str) -> String {
    let tags: HashSet<&str> = [
        "p",
        "br",
        "hr",
        "strong",
        "em",
        "u",
        "s",
        "b",
        "i",
        "mark",
        "h2",
        "h3",
        "h4",
        "h5",
        "h6",
        "ul",
        "ol",
        "li",
        "blockquote",
        "pre",
        "code",
        "a",
        "img",
        "table",
        "thead",
        "tbody",
        "tfoot",
        "tr",
        "th",
        "td",
        "caption",
        "figure",
        "figcaption",
        "oembed",
        "span",
        "div",
    ]
    .into_iter()
    .collect();

    let mut attributes: HashMap<&str, HashSet<&str>> = HashMap::new();
    attributes.insert("a", ["href", "title", "target"].into_iter().collect());
    attributes.insert(
        "img",
        ["src", "alt", "width", "height", "class"]
            .into_iter()
            .collect(),
    );
    attributes.insert("figure", ["class"].into_iter().collect());
    attributes.insert("figcaption", ["class"].into_iter().collect());
    attributes.insert("div", ["class"].into_iter().collect());
    attributes.insert("span", ["class"].into_iter().collect());
    attributes.insert("p", ["class"].into_iter().collect());
    attributes.insert("h2", ["class"].into_iter().collect());
    attributes.insert("h3", ["class"].into_iter().collect());
    attributes.insert("h4", ["class"].into_iter().collect());
    attributes.insert("ul", ["class"].into_iter().collect());
    attributes.insert("ol", ["class"].into_iter().collect());
    attributes.insert("li", ["class"].into_iter().collect());
    attributes.insert("blockquote", ["class"].into_iter().collect());
    attributes.insert("pre", ["class"].into_iter().collect());
    attributes.insert("code", ["class"].into_iter().collect());
    attributes.insert("table", ["class"].into_iter().collect());
    attributes.insert("td", ["colspan", "rowspan", "class"].into_iter().collect());
    attributes.insert("th", ["colspan", "rowspan", "class"].into_iter().collect());
    attributes.insert("oembed", ["url"].into_iter().collect());

    let url_schemes: HashSet<&str> = ["http", "https"].into_iter().collect();

    let mut builder = ammonia::Builder::default();
    builder
        .tags(tags)
        .tag_attributes(attributes)
        .url_schemes(url_schemes)
        .link_rel(Some("noopener noreferrer"))
        .strip_comments(true);

    builder.clean(html).to_string()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn slug_basico() {
        assert_eq!(
            slugify("¡Análisis de la temporada 2026!"),
            "analisis-de-la-temporada-2026"
        );
        assert_eq!(slugify("  "), "noticia");
    }

    #[test]
    fn limpia_scripts() {
        let out = sanitize_html("<p>Hola <strong>mundo</strong></p><script>alert(1)</script>");
        assert!(out.contains("<strong>mundo</strong>"));
        assert!(!out.contains("script"));
    }

    #[test]
    fn conserva_oembed_y_bloquea_iframe() {
        let out = sanitize_html(
            r#"<figure class="media"><oembed url="https://www.youtube.com/watch?v=abc"></oembed></figure><iframe src="https://evil.example"></iframe>"#,
        );
        assert!(out.contains("oembed"));
        assert!(!out.contains("iframe"));
    }

    #[test]
    fn cuenta_lectura() {
        assert_eq!(reading_time(""), 0);
        assert_eq!(reading_time("<p>una dos tres</p>"), 1);
    }
}
