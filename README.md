# lampss

Website for LAMPSS, a workshop at NoDaLiDa. It is a static site with no build step.

## Running it

Serve the repository root with any static file server and open the printed address:

```bash
python3 -m http.server 8000
```

The site is meant to be published with GitHub Pages from the root of `main`.

## Structure

```
index.html      the landing page
css/style.css   all styling for the site
robots.txt      tells crawlers the whole site may be indexed and where the sitemap is
sitemap.xml     lists every page; add a line here whenever a page is added
```

## Security

`index.html` sets a content security policy that only allows stylesheets and images from the site itself, and no scripts.
A page that later needs JavaScript, fonts or embeds from elsewhere must widen that policy, otherwise the browser blocks them.

## Search engines

`index.html` carries the title, description, canonical address and `robots` meta tag that search engines read.
The canonical address assumes the site is served at `https://aaunlp.github.io/lampss/`; change it in `index.html`, `robots.txt` and `sitemap.xml` if the site moves to its own domain.
Crawlers only read `robots.txt` at the root of a host, so it takes effect once the site has its own domain; until then the `robots` meta tag does the work.
