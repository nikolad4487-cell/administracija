-- Native relationships used to assemble the project order workspace.
insert into adminpoint.business_resource_contracts(resource,module_code) values
 ('quote_items','invoices'),('payment_installments','payments'),('invoice_metadata','invoices');
insert into adminpoint.business_reference_contracts(child_resource,field,parent_resource) values
 ('services','category_id','categories'),('messages','order_id','orders'),('quotes','order_id','orders'),('payments','order_id','orders'),('refunds','payment_id','payments'),('order_files','order_id','orders'),('quote_items','quote_id','quotes'),('payment_installments','order_id','orders'),('invoice_metadata','order_id','orders');
