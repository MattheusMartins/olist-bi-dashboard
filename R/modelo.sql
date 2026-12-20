-- Mediana por UF e prefixo textual. Um CEP não pode multiplicar os itens.
CREATE TEMP TABLE geo AS
WITH ponto AS (
  SELECT geolocation_state AS uf, geolocation_zip_code_prefix AS cep,
    try_cast(geolocation_lat AS DOUBLE) AS lat, try_cast(geolocation_lng AS DOUBLE) AS lon
  FROM localidades
)
SELECT uf, cep, median(lat) AS lat, median(lon) AS lon
FROM ponto WHERE lat BETWEEN -34 AND 6 AND lon BETWEEN -74 AND -34
GROUP BY uf, cep;

CREATE TEMP TABLE cliente AS
SELECT c.customer_id AS chave, c.customer_unique_id AS cliente, c.customer_state AS uf,
       c.customer_city AS cidade, g.lat, g.lon
FROM pessoas c LEFT JOIN geo g ON g.cep=c.customer_zip_code_prefix AND g.uf=c.customer_state;

CREATE TEMP TABLE item AS
SELECT i.order_id AS id, i.order_item_id::INTEGER AS linha, i.product_id AS produto,
       i.seller_id AS vendedor, v.seller_state AS origem, v.seller_city AS vendedor_cidade, i.shipping_limit_date::DATE AS limite, p.product_category_name AS categoria,
       t.product_category_name_english AS categoria_en,
       round(i.price::DECIMAL(14,2)*100)::BIGINT AS preco,
       round(i.freight_value::DECIMAL(14,2)*100)::BIGINT AS frete,
       p.product_weight_g::DOUBLE AS peso_g, p.product_photos_qty::INTEGER AS fotos,
       g.lat, g.lon
FROM linhas i LEFT JOIN catalogo p USING(product_id)
LEFT JOIN vendedores v USING(seller_id)
LEFT JOIN traducao t ON t.product_category_name=p.product_category_name
LEFT JOIN geo g ON g.cep=v.seller_zip_code_prefix AND g.uf=v.seller_state;

CREATE TEMP TABLE pagamento AS
SELECT order_id AS id, payment_sequential::INTEGER AS sequencia, payment_type AS meio,
       payment_installments::INTEGER AS parcelas,
       round(payment_value::DECIMAL(14,2)*100)::BIGINT AS valor
FROM recebimentos;

-- Itens, avaliações e pagamentos são reduzidos separadamente a uma linha por pedido.
CREATE TEMP TABLE pedido AS
WITH valores AS (
 SELECT id, count(*)::INTEGER AS itens, count(distinct vendedor)::INTEGER AS vendedores,
        sum(preco)::BIGINT AS produtos, sum(frete)::BIGINT AS frete, sum(peso_g)/1000.0 AS peso,
        CASE WHEN count(distinct origem)>1 THEN 'Várias' ELSE max(origem) END AS origem,
        CASE WHEN count(distinct vendedor)=1 THEN max(lat) END AS lat_v,
        CASE WHEN count(distinct vendedor)=1 THEN max(lon) END AS lon_v
 FROM item GROUP BY id
), pg AS (
 SELECT id, sum(valor)::BIGINT AS pago, count(*)::INTEGER AS registros,
        string_agg(distinct meio, ', ' ORDER BY meio) AS meios,
        max(parcelas) AS max_parcelas FROM pagamento GROUP BY id
), av AS (
 SELECT order_id AS id, avg(review_score::DOUBLE) AS nota,
        max(review_answer_timestamp::TIMESTAMP) AS resposta FROM notas GROUP BY order_id
)
SELECT o.order_id AS id, o.order_status AS status, o.order_purchase_timestamp::TIMESTAMP AS compra,
       o.order_approved_at::TIMESTAMP AS aprovacao, o.order_delivered_carrier_date::TIMESTAMP AS envio,
       o.order_delivered_customer_date::TIMESTAMP AS entrega, o.order_estimated_delivery_date::TIMESTAMP AS prevista,
       c.cliente, c.uf, c.cidade, c.lat, c.lon, v.* EXCLUDE(id,lat_v,lon_v),
       pg.* EXCLUDE(id), av.nota, av.resposta,
       CASE WHEN v.lat_v IS NOT NULL AND c.lat IS NOT NULL THEN
         12742*asin(sqrt(least(1.0, pow(sin(radians(c.lat-v.lat_v)/2),2)
              +cos(radians(c.lat))*cos(radians(v.lat_v))*pow(sin(radians(c.lon-v.lon_v)/2),2))))
       END AS km
FROM ordens o LEFT JOIN cliente c ON c.chave=o.customer_id
LEFT JOIN valores v ON v.id=o.order_id
LEFT JOIN pg ON pg.id=o.order_id LEFT JOIN av ON av.id=o.order_id;
